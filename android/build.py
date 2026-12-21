"""Build the offline companion with SDK 35. Private local debug package only."""
import os,shutil,subprocess as sp,tempfile,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent
os.chdir(root)
sdk=Path(os.environ.get('ANDROID_HOME',Path.home()/'AppData/Local/Android/Sdk'))
jdk=Path(os.environ.get('JAVA_HOME','C:/Program Files/Android/Android Studio/jbr'))
tools=sdk/'build-tools/35.0.1'
platform=sdk/'platforms/android-35/android.jar'
os.environ['JAVA_HOME']=str(jdk)
def run(*cmd):sp.run([str(x) for x in cmd],check=True)
out=root.parent/'qa-output'
out.mkdir(exist_ok=True)
key=Path.home()/'.android/plotline-local-debug.jks'
key.parent.mkdir(parents=True,exist_ok=True)
if not key.exists():
 run(jdk/'bin/keytool','-genkeypair','-keystore',key,'-storepass','android','-keypass','android','-alias','local','-keyalg','RSA','-keysize','2048','-validity','3650','-dname','CN=Android Debug,O=Android,C=US')
with tempfile.TemporaryDirectory(prefix='slide-reader-') as name:
 d=Path(name);classes=d/'classes';classes.mkdir()
 res=d/'resources.zip'
 run('node','assets.mjs',d/'assets')
 run(tools/'aapt2','compile','--dir',root/'res','-o',res)
 run(tools/'aapt2','link','-I',platform,'--manifest',root/'AndroidManifest.xml','-A',d/'assets','-o',d/'unsigned.apk',res)
 run(jdk/'bin/javac','-encoding','UTF-8','-source','8','-target','8','-classpath',platform,'-d',classes,root/'ReaderActivity.java')
 run(tools/'d8.bat','--min-api','26','--lib',platform,'--output',d,*classes.rglob('*.class'))
 with zipfile.ZipFile(d/'unsigned.apk','a') as z:z.write(d/'classes.dex','classes.dex')
 run(tools/'zipalign','-f','4',d/'unsigned.apk',d/'aligned.apk')
 apk=out/'Plotline.apk'
 run(tools/'apksigner.bat','sign','--ks',key,'--ks-pass','pass:android','--out',apk,d/'aligned.apk')
 run(tools/'apksigner.bat','verify',apk)
 print('Verified',apk)
