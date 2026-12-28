"""Run in Unreal Editor, with Manzel.glb beside the uproject."""
import unreal as ue
from pathlib import Path
import uuid
source = Path(ue.Paths.convert_relative_path_to_full(ue.Paths.project_dir())) / 'Manzel.glb'
if not source.is_file():
    raise FileNotFoundError(str(source))
dest = '/Game/Homes/H' + uuid.uuid4().hex[:10]
task = ue.AssetImportTask()
for key, value in dict(filename=str(source), destination_path=dest, automated=True, save=True, replace_existing=False).items():
    task.set_editor_property(key, value)
ue.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
assets = ue.EditorAssetLibrary.list_assets(dest, recursive=True)
meshes = [m for m in map(ue.load_asset,assets) if isinstance(m,ue.StaticMesh)]
if not meshes:
    raise RuntimeError('No static meshes imported. Check the Interchange glTF plugin and Output Log.')
levels = ue.get_editor_subsystem(ue.LevelEditorSubsystem)
actors = ue.get_editor_subsystem(ue.EditorActorSubsystem)
if not levels.new_level(dest + '/Home'):
    raise RuntimeError('Could not create level')
origin = ue.Vector(0,0,0)
for mesh in meshes:
    actor = actors.spawn_actor_from_object(mesh,origin)
    actor.set_actor_label(mesh.get_name())
sun = actors.spawn_actor_from_class(ue.DirectionalLight,ue.Vector(0,0,600),ue.Rotator(roll=0,pitch=-36,yaw=-42))
sun.light_component.set_mobility(ue.ComponentMobility.MOVABLE)
sun.light_component.set_intensity(6.5)
sky = actors.spawn_actor_from_class(ue.SkyLight,origin)
sky.light_component.set_mobility(ue.ComponentMobility.MOVABLE)
actors.spawn_actor_from_class(ue.SkyAtmosphere,origin)
actors.spawn_actor_from_class(ue.PlayerStart,ue.Vector(0,0,115))
lamp = actors.spawn_actor_from_class(ue.PointLight,ue.Vector(0,0,245))
lamp.light_component.set_mobility(ue.ComponentMobility.MOVABLE)
lamp.light_component.set_intensity(2100)
levels.save_current_level()
ue.log('Manzel: %d meshes in %s/Home. Check PlayerStart, collision, lighting and default map.'%(len(meshes),dest))
