extends Node3D
var eye: Camera3D
var start: Transform3D
var sun: DirectionalLight3D
var sky: Environment
var origin := Vector2(120,1110)
var finger := -1
var stick := Vector2.ZERO
var touches := {}
var hud: Control
var walls := []
var polygon := PackedVector2Array()
var shift := 0

func button(title: String, x: int, handler: Callable):
 var b := Button.new()
 b.text = title
 b.position = Vector2(x,45)
 b.custom_minimum_size = Vector2(114,72)
 b.add_theme_font_size_override("font_size",30)
 b.pressed.connect(handler)
 hud.add_child(b)

func _ready():
 hud = Control.new()
 hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
 add_child(hud)
 hud.draw.connect(draw_stick)
 button("<",25,exit_tour)
 button("Light",158,cycle_time)
 button("Home",291,reset_eye)
 var path := "user://home.glb"
 if OS.has_feature("android") and not FileAccess.file_exists(path):
  path = "/data/data/sa.manzel.studio/files/home.glb"
 if not OS.has_feature("android") and OS.get_cmdline_user_args().size():
  path = OS.get_cmdline_user_args()[0]
 var data := GLTFState.new()
 var doc := GLTFDocument.new()
 if doc.append_from_file(path,data) != OK:
  var error := Label.new()
  error.text = "GLB unavailable"
  error.position = Vector2(100,220)
  hud.add_child(error)
  return
 var house := doc.generate_scene(data)
 add_child(house)
 var cams := house.find_children("*","Camera3D",true,false)
 if cams.size():
  eye = cams[0]
 else:
  eye = Camera3D.new()
  add_child(eye)
  eye.position.y = 1.58
 eye.current = true
 eye.fov = 76
 start = eye.global_transform
 var info = {}
 if FileAccess.file_exists(path+".json"):
  info = JSON.parse_string(FileAccess.get_file_as_string(path+".json"))
 walls = info.get("walls",[])
 for p in info.get("floor",[]):
  polygon.append(Vector2(p[0],p[1]))
 sky = Environment.new()
 sky.background_mode = Environment.BG_SKY
 sky.sky = Sky.new()
 sky.sky.sky_material = ProceduralSkyMaterial.new()
 sky.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
 sky.ambient_light_color = Color("fff9f3")
 sky.ambient_light_energy = .49
 sky.tonemap_mode = Environment.TONE_MAPPER_ACES
 eye.environment = sky
 sun = DirectionalLight3D.new()
 sun.shadow_enabled = true
 sun.directional_shadow_max_distance = 35
 sun.shadow_bias = .035
 add_child(sun)
 var lamps = info.get("lamps",[[eye.position.x,2.65,eye.position.z]])
 lamps.sort_custom(func(a,b):return Vector3(a[0],a[1],a[2]).distance_to(eye.position)<Vector3(b[0],b[1],b[2]).distance_to(eye.position))
 for i in range(min(6,lamps.size())):
  var lamp := OmniLight3D.new()
  add_child(lamp)
  var q = lamps[i]
  lamp.position = Vector3(q[0],q[1]-.17,q[2])
  lamp.light_color = Color("ffe5cb")
  lamp.light_energy = 1.4
  lamp.omni_range = 5.2
  lamp.shadow_enabled = i<2
 shift = clampi(int(info.get("time",0)),0,2)
 lighting()
 print("MANZEL ",house.find_children("*","MeshInstance3D",true,false).size()," camera ",eye.position," walls ",walls.size())

func lighting():
 sun.rotation_degrees = Vector3([-47,-19,-55][shift],[-32,65,14][shift],0)
 sun.light_color = [Color("fff5ea"),Color("ffb079"),Color("aac6ff")][shift]
 sun.light_energy = [1.8,1.3,.09][shift]
 sky.ambient_light_energy = [.49,.34,.14][shift]
 sky.background_energy_multiplier = [1.,.62,.05][shift]

func cycle_time():
 if eye:
  shift = (shift+1)%3
  lighting()

func reset_eye():
 if eye:
  eye.global_transform = start
  eye.fov = 76

func draw_stick():
 hud.draw_circle(origin,83,Color(0.04,.15,.13,.45))
 hud.draw_circle(origin+stick*51,31,Color(.82,1,.94))

func _unhandled_input(e):
 if not eye:return
 if e is InputEventScreenTouch:
  if e.pressed:
   if e.position.distance_to(origin)<112 and finger==-1:
    finger=e.index
   else:touches[e.index]=e.position
  else:
   touches.erase(e.index)
   if finger==e.index:
    finger=-1
    stick=Vector2.ZERO
    hud.queue_redraw()
 if e is InputEventScreenDrag:
  if e.index==finger:
   stick=((e.position-origin)/68).limit_length()
   hud.queue_redraw()
  elif touches.has(e.index):
   if touches.size()==2:
    var pts=touches.values()
    var gap=pts[0].distance_to(pts[1])
    touches[e.index]=e.position
    pts=touches.values()
    eye.fov=clamp(eye.fov*gap/max(8.,pts[0].distance_to(pts[1])),34,94)
   else:
    touches[e.index]=e.position
    eye.rotation.y-=e.relative.x*.003
    eye.rotation.x=clamp(eye.rotation.x-e.relative.y*.003,-1.4,1.4)

func _process(delta):
 if not eye or stick.length()<.08:return
 var p=Vector2(eye.position.x,eye.position.z)+stick.rotated(-eye.rotation.y)*min(.09,delta*2.2)
 if polygon.size()>2 and not Geometry2D.is_point_in_polygon(p,polygon):return
 for w in walls:
  if Geometry2D.get_closest_point_to_segment(p,Vector2(w[0],w[1]),Vector2(w[2],w[3])).distance_to(p)<.22:return
 eye.position=Vector3(p.x,eye.position.y,p.y)

func exit_tour():
 get_tree().quit()

func _notification(what):
 if what==NOTIFICATION_WM_GO_BACK_REQUEST:exit_tour()
