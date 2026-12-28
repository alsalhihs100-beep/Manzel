# Run from repo root with official Godot 4.8 android_release.apk and apktool 2.11.1
import xml.etree.ElementTree as E,sys,subprocess as s,shutil,zipfile,os,pathlib,tempfile
P=pathlib.Path
run=lambda *args:s.run(args,check=True)
jar,template=sys.argv[1:]
bt=P(os.environ['BT'])
work=tempfile.TemporaryDirectory()
d=P(work.name)/'template'
run('java','-jar',jar,'d','-s',template,'-o',d)
a='{http://schemas.android.com/apk/res/android}'
E.register_namespace('android',a[1:-1])
m=d/'AndroidManifest.xml'
r=E.parse(m)
app=r.find('application')
src=E.parse('AndroidManifest.xml')
pkg=src.getroot().get('package')
r.getroot().set('package',pkg)
r.getroot().insert(0,src.find('uses-permission'))
app.remove(app.find('activity-alias'))
app.remove(app.find('profileable'))
app.attrib.update(src.find('application').attrib)
app.set(a+'isGame','false')
app.attrib.pop(a+'appCategory',None)
app.set(a+'icon','@drawable/manzel')
tour=app.find('activity')
for k,v in dict(process=':tour',screenOrientation='portrait',launchMode='standard',supportsPictureInPicture='false').items():tour.set(a+k,v)
app.append(src.find('application/activity'))
for p in app.findall('provider'):p.set(a+'authorities',p.get(a+'authorities').replace('com.godot.game',pkg))
r.write(m,encoding='utf-8')
y=d/'apktool.yml'
y.write_text(y.read_text().replace('versionCode: 1\n','versionCode: 25\n').replace('versionName: 1.0\n','versionName: 8.7.0\n').replace('minSdkVersion: 24','minSdkVersion: 26'))
for lib in (d/'lib').iterdir():
 if lib.name!='arm64-v8a':shutil.rmtree(lib)
shutil.rmtree(d/'assets/dexopt',ignore_errors=True)
shutil.copy('res/values/styles.xml',d/'res/values/manzel.xml')
shutil.copy('res/drawable/icon.xml',d/'res/drawable/manzel.xml')
base=d/'base.apk'
run('java','-jar',jar,'b',d,'-o',base)
run('bash','build.sh')
with zipfile.ZipFile(base,'a') as f, zipfile.ZipFile('build/Manzel.apk') as web:
 f.writestr('classes2.dex',web.read('classes.dex'))
 for n in web.namelist():
  if n.startswith('assets/'):f.writestr(n,web.read(n),zipfile.ZIP_DEFLATED)
 for n in ['project.godot','tour.gd','tour.tscn','LICENSE.txt']:f.write('Godot/'+n,'assets/'+n)
out='build/Manzel-Godot-8.7.0.apk'
run(bt/'zipalign','-P','16','-f','4',base,d/'aligned.apk')
run(bt/'apksigner','sign','--ks',os.environ['KEYSTORE'],'--ks-pass','env:KS_PASS','--ks-key-alias','manzel','--out',out,d/'aligned.apk')
run(bt/'apksigner','verify','--verbose',out)
