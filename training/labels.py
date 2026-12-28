"""Train the on-device Arabic label suggester on synthetic text only."""
import random,json
from PIL import Image,ImageFont,ImageDraw
import numpy as np
from sklearn.neural_network import MLPClassifier
random.seed(43)
names=['صالة','مجلس','غرفة نوم','نوم رئيسية','مطبخ','حمام','مغسلة','ممر','غرفة غسيل','درج','أخرى']
texts=[['صالة','الصالة','صاله'],['مجلس','المجلس'],['غرفة نوم','غرفة نوم 1','غرفة نوم ٢','غرفة نوم ١','غرفة نوم 2'],['نوم رئيسية','غرفة نوم رئيسية'],['مطبخ','المطبخ'],['حمام','حمام و مغسلة','حمام ومغسلة','دورة مياه'],['مغسلة','مغاسل'],['ممر','مدخل'],['غرفة غسيل','غرفة غسل'],['غرفة درج','درج'],['شرفة','غرفة طعام','مستودع','مكتب','حديقة','مصعد','فناء','مخزن']]
fonts=[ImageFont.truetype('/usr/share/fonts/truetype/'+f+'.ttf',40) for f in ['noto/NotoSansArabic-Regular','noto/NotoSansArabic-Bold','noto/NotoNaskhArabic-Regular','noto/NotoNaskhArabic-Bold','noto/NotoKufiArabic-Regular','dejavu/DejaVuSans','dejavu/DejaVuSans-Bold']]
X=[];Y=[]
for i,labels in enumerate(texts):
 for _ in range(420):
  font=random.choice(fonts)
  text=random.choice(labels)+random.choice([' ','  ',' ']) +random.choice(['m² ','m² ','م² ','m²  '])+''.join(random.choices('٠١٢٣٤٥٦٧٨٩',k=random.randint(1,4)))
  img=Image.new('L',(850,130))
  ImageDraw.Draw(img).text((825,65),text,anchor='rm',font=font,direction='rtl',fill=255,stroke_width=random.choice([0,0,1]))
  img=img.crop(img.getbbox());H=random.randint(7,23)
  img=img.resize((int(img.width*H/img.height*random.uniform(.87,1.17)),H))
  a=np.asarray(img).astype(float);a[a<random.randint(25,110)]=0
  y,x=np.nonzero(a)
  if len(y)<10:continue
  x=x-x.min();y=y-y.min();w=x.max()+1;h=y.max()+1
  z=np.bincount((y*8//h)*40+x*40//w,weights=a[a>0],minlength=320)
  X.append(np.r_[z/(z.mean()+.001),w/h]);Y.append(i)
m=MLPClassifier(hidden_layer_sizes=(56,),max_iter=110,random_state=41,early_stopping=True).fit(X,Y)
print('synthetic holdout',m.best_validation_score_)
out=[names,*[a.T.round(5).tolist() for a in [m.coefs_[0],m.intercepts_[0],m.coefs_[1],m.intercepts_[1]]]]
open('assets/labels.js','w').write('const arabicNet='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';')
