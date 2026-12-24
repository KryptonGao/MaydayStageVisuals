"""Rebuild the stereo theatre mix and its 50 Hz lighting cues, without rendering video."""
import json,subprocess
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.ndimage import uniform_filter1d,maximum_filter1d,gaussian_filter1d
root=Path(__file__).resolve().parent.parent
sr,music=read(root/'.work/music/master2.wav')
music=music.astype('f')/32768
fx=np.zeros_like(music)
rnd=np.random.default_rng(5525)
def n(t):return round(t*sr)
def times(d):return np.arange(n(d))/sr
def sine(t):return np.sin(np.pi*2*t)
def noise(t,lo,hi):
 x=sosfilt(butter(3,[lo,hi],'bandpass',fs=sr,output='sos'),rnd.normal(size=len(t)))
 return x/max(.001,x.std())
def put(at,x,lvl=0,pan=0):
 a=n(at)
 x=x/max(abs(x).max(),1e-8)*10**(lvl/20)
 if x.ndim==1:
  p=np.broadcast_to(pan,len(x))
  x=np.column_stack([x*np.sqrt(1-p),x*np.sqrt(1+p)])
 fx[max(a,0):a+len(x)]+=x[max(-a,0):min(len(x),len(fx)-a)]
def impact(at,db=-15,key=43.,length=3.3):
 t=times(length)
 sub=sine(key*t+4.35*(1-np.exp(-t*20))+.055*sine(3.3*t))
 sub+=.23*sine(2*key*t+3*(1-np.exp(-t*16)))+.19*sine(1.49*key*t)
 sub*=np.exp(-t/length*5.4)
 head=noise(t,67,326)*np.exp(-t*9)+.22*noise(t,452,4700)*np.exp(-t*24)
 put(at,(sub+.36*head)*np.minimum(t/.008,1.),db)
 put(at,noise(t,170,1580)*np.exp(-t*6/length)*np.minimum(1,t/.027),db-11)
def wind(at,pre=1.25,post=.64,db=-21,direction=1,wide=.72):
 t=times(pre+post);dt=t-pre
 e=np.exp(np.minimum(dt/pre,-dt/post)*3.8)
 x=noise(t,75,470)*.31+.51*noise(t,245,2300)*e+.14*noise(t,1950,8000)*e*e
 x+=.68*sine(90*t+53*pre*e)*(dt<.0)*np.minimum(-dt*80,1)
 x+=.47*sine(51*t-4.6*e)*e
 put(at-pre,x*e,db,np.tanh(dt*5.6)*wide*direction)
def tap(at,db=-16,pan=-.03):
 t=times(.12)
 x=(noise(t,180,6800)*.56+sine(930*t+np.exp(-t*421))+.58*sine(487*t))*np.exp(-156*t)+sine(158*t)*np.exp(-84*t)
 put(at,x,db,pan)
def glitter(at,pitch=1.,db=-24):
 t=times(4.4)
 x=sum(sine(554.365*pitch*m*t+o)*a*np.exp(-t*decay) for m,o,a,decay in [(1,0,1,1.9),(2,.4,.54,1.49),(3.01,.12,.13,2.2),(4.02,0,.07,4)])
 put(at,x*np.minimum(t/.017,1),db,-.16)
def boomfest(at,k,db):
 for i in range(k):
  t=times(1.25)
  x=noise(t,45,290)*np.exp(-7.4*t)+.42*noise(t,450,4500)*np.exp(-19*t)
  put(at+.38*i+rnd.uniform(0,.25),x,db+rnd.uniform(-3,2),rnd.uniform(-.7,.7))

def breath(at,duration,db,side,top=3300):
 # Two quadrature bands sweep up along the wall and cut off just before the hit.
 t=times(duration); u=t/duration
 phase=205*t+(top-205)*duration*u**3.4/3.4
 rush=noise(t,26,460)*sine(phase)+noise(t,26,460)*sine(phase+.25)
 e=np.sin(np.pi/2*u)**1.8*np.minimum((1-u)*12,1.)
 x=(rush*.64+noise(t,125,1030)*.78+noise(t,2200,8200)*.15*u)*e
 put(at-duration,x,db,side*.78*np.tanh(4*(u-.58)))

def rib(at,pitch,side,db,speed=1.):
 # A flanged metal rib passes one ear. The initial clack and the decaying
 # inharmonic modes fall in pitch together as the camera overtakes it.
 t=times(.17); d=.007/speed
 phase=pitch*(.80*t+.47*d*(1-np.exp(-t/d)))
 ring=sum(a*sine(phase*m+rnd.random())*np.exp(-t*b*speed)
          for m,a,b in [(1,.92,39),(1.64,.56,55),(2.81,.28,89),(5.32,.17,104)])
 click=noise(t,240,5600)*np.exp(-t*184*speed)
 rasp=noise(t,950,7400)*np.exp(-t*53*speed)*.35
 put(at,(ring+click+rasp)*np.minimum(t*920,1),db,side)

def bore(at,d,db,side,pitch,count):
 # Passage through the perforated typography. Keep the sub centred and split
 # the ribs between the two walls. Shortening the gaps implies acceleration.
 t=times(d); u=t/d
 phase=(5.5*u+9*u*u)*d
 tremor=.58+.42*sine(phase*2)**4
 bed=noise(t,45,161)+.48*noise(t,161,530)
 put(at-d,bed*tremor*np.sin(np.pi*u**1.34)**.68,db-1)
 breath(at-.014,d*(1.68 if side<0 else 1.31),db+.4,side,pitch*(7.4 if count%2 else 10.5))
 # At speed the two walls are heard as independent rattling reflections.
 # The first and last openings get a longer, hollow, lower-pitched resonance.
 for wall in (-1,1):
  rate=(count-.3*wall)*(u*.68+.32*u*u)
  wobble=np.maximum(sine(rate),0)**3
  rumble=noise(t,115,290)*.7+noise(t,370,1520)*.54+noise(t,1840,4700)*.26
  put(at-d,rumble*(.25+.75*wobble)*np.sin(np.pi*u**1.21)**.63,db-1.1,wall*.995)
 if count>=5:
  rib(at-d+.022,pitch*.47,side*.90,db-2.8,.72)
  rib(at-.037,pitch*.62,-side*.94,db-1.4,.86)
 for i,v in enumerate(np.linspace(.03,.94,count)):
  t0=at-d*(1-v)**1.32
  p=side*(-1)**i*rnd.uniform(.89,.995)
  f=pitch*rnd.uniform(.92,1.11)*(.80+.51*v)
  rib(t0,f,p,db-2.2+3.8*v,.9+.67*v)
  if i%3==1:
   rib(t0+.013,f*.7,-p,db-7.6,1.25)
 # A brief release in the opposite channel at the far lip.
 t=times(.39)
 put(at-.018,(noise(t,116,912)+.26*noise(t,1500,7900))*np.exp(-t*14)*np.minimum(t*56,1),db-2,-side*.76)

def pluck(at,hz,side,db):
 t=times(.45)
 phase=hz*(t+.00016*(1-np.exp(-t*29)))
 harmonics=sum(sine(phase*k*(1+.000008*k*k))*np.exp(-t*(8+.68*k))/k**.36
               for k in (1,2,3,4,5,6,7,8,11,12,14,17))
 x=np.tanh(harmonics*1.13)*.72+noise(t,2100,8800)*np.exp(-t*72)*.38
 put(at,x*np.minimum(t*1100,1),db,side)

def burst(at,soft=False):
 # Debris moving outwards, leaving the lead vocal unobstructed in the centre.
 for i in range(17):
  p=(-1)**i*rnd.uniform(.35,.92); delay=rnd.uniform(.008,.61)**1.56
  t=times(.21)
  x=noise(t,1350 if soft else 690,7600)*np.exp(-t*rnd.uniform(32,125))
  put(at+delay,x*np.minimum(t*900,1),-26.-12*delay-3*soft,p)
  if not soft and i%3==0:rib(at+delay,rnd.uniform(280,710),p,-25-12*delay,1.35)
 for side in [-1,1]:
  t=times(.76)
  e=np.minimum(t*48,1)*np.exp(-t*7.5)
  put(at,(noise(t,120,1140)+.23*noise(t,1550,7400))*e,-20-3*soft,side*.94*np.tanh(15*t))

def tear(at):
 # Crackle follows a travelling fracture, then the two edges flap away.
 for j in range(2):
  t=times(.46); u=t/.46
  fib=noise(t,780+j*270,9700)
  grain=np.interp(u,np.linspace(0,1,116),rnd.random(116))**2
  x=(fib*(.16+1.6*grain)+.38*noise(t,172,760))*np.sin(np.pi*u)**.75
  put(at-.33+j*.11,x,-17.-2*j,(-1)**j*.86*np.tanh((u-.55)*6))
 for dt,pan in [(.014,-.65),(.061,.82),(.178,-.85),(.271,.58)]:
  t=times(.15)
  put(at+dt,(noise(t,167,700)+.11*noise(t,1100,8200))*np.exp(-t*49)*np.minimum(210*t,1),-20.-23*dt,pan)
# For large movements use both the level and the arrival-time difference
# between the ears. Only panned air and transients get the delay, never bass.
def track(at,x,pan,db):
 p=np.clip(np.broadcast_to(pan,len(x)),-1,1)
 idx=np.arange(len(x))
 out=[]
 for ear in (-1,1):
  delay=sr*.00055*np.maximum(-ear*p,0.)
  out.append(np.interp(idx-delay,idx,x)*np.sqrt(1+.90*ear*p))
 put(at,np.column_stack(out),db)

def whip(at,d,db,side,up=0):
 # at is the closest pass. Vary the pitch according to radial velocity
 # and darken the rear of the pass. A short echo reveals the far side.
 t=times(d); u=t/d; z=(u-.48)*7.94
 r=np.hypot(z,.66); pan=side*z/r
 a=.7+.55*up
 arrival=.42-.37*z/r+up*.68*u
 phase=np.cumsum(arrival)*(a*710/sr)
 air=noise(t,69,580)*.69+noise(t,230,2900)*(.13+.39*arrival)
 silk=noise(t,85,545)*sine(phase)+noise(t,85,545)*sine(phase+.25)
 air+=silk*.59+.32*arrival*noise(t,2500,8700)
 e=np.sin(np.pi*u)**.6/r**.84
 track(at-.48*d,air*e,pan,db)
 low=sine(np.cumsum((.66+arrival)*104/sr))+.42*noise(t,77,229)
 put(at-.48*d,low*e,db-3,pan*.49)
 # Low-pass reflected air lingers at the edge from which we came.
 h=times(.37)
 put(at+.043,noise(h,110,1110)*np.exp(-13*h)*np.minimum(120*h,1),db-9,-side*.78)

def retreat(at,d,db,roll=0,metal=False):
 # A broad, close spectrum collapses rapidly to a distant point.
 # at = moment of recoil, internal pitch drops in proportion to range.
 t=times(d); u=t/d
 e=np.sin(np.pi*u)**.54*np.exp(-u*2.92)
 phase=np.cumsum(118+1710*np.exp(-u*8))/sr
 p=np.cos(2*np.pi*(roll*u**.68+.19)) if roll else 0
 for wing in (-1,1):
  bright=(noise(t,59,420)*sine(phase)+noise(t,59,420)*sine(phase+.25))
  near=bright+.41*noise(t,1800,9200)*np.exp(-u*9)
  distant=noise(t,110,550)
  x=e*(distant*(.51+.75*u)+near*(1-u)**2)
  track(at-.087*d,x,.92*(wing*(1-u)**3+p*u),db-.72)
 # The pitch drop stops on a tuned low fundamental.
 low=.71*sine(49*t+11.3*d*(1-np.exp(-u*13)))+.73*noise(t,58,205)
 put(at-.087*d,low*e,db-2.3)
 if metal:
  for i in range(22):
   v=rnd.random()**1.6
   side=(-1)**i*(1.-.85*v)
   rib(at+d*v*.61,(1.-.65*v)*rnd.uniform(365,1130),side,db-7.-8*v,1.21)
 if roll:
  orbit(at-.18*d,d,db-1,roll)

def orbit(at,d,db,turns):
 # Stereo accelerando, alternating near/far spectral colour as the camera rolls.
 t=times(d); u=t/d
 angle=turns*(.18*u+.82*u*u)
 pan=sine(angle)
 near=.5+.5*sine(angle+.25)
 phase=np.cumsum(105.+440.*u*u+108*near)/sr
 weather=noise(t,75,810)+.44*noise(t,1850,7600)*near**2
 metal=noise(t,45,194)*sine(phase)+noise(t,45,194)*sine(phase+.25)
 x=(weather+metal)*(.39+.65*near)*np.sin(np.pi*u**1.44)**.79
 track(at,x,.97*pan,db)

def shards(at,d,db,count,reverse=False,glass=False):
 # Paired fracture and reassembly use related material resonances. Reverse
 # the radiation envelopes, not the song. The centre remains open for the singer.
 for i in range(count):
  u=rnd.random()**1.8
  dt=rnd.uniform(.052,.18)
  t=times(dt);v=t/dt
  hz=rnd.uniform(710,2700) if glass else rnd.uniform(150,578)
  phase=hz*t*(1.-v*rnd.uniform(.015,.12))
  ring=sine(phase)+.51*sine(phase*1.442)+.34*sine(phase*2.87)
  body=.77*noise(t,500,6300)*np.exp(-v*11.)+.43*ring*np.exp(-v*5.)
  x=body*np.minimum(t*840.,1.)*np.minimum((1.-v)*8.,1.)
  pan=(-1)**i*(.23+.74*(1-(1-u)**2))
  put(at-d*u-dt if reverse else at+d*u,x[::-1] if reverse else x,
      db+1.-u*6.+rnd.uniform(-3.,.2),pan)

def fold(at,d,strength):
 # The hard snap of folding stock followed by the much lighter sound of paper.
 for j in range(3):
  t=times(.19); u=t/.19
  e=np.exp(-u*8)*np.minimum(t*1100.,1.)
  paper=noise(t,730,10600)+.81*noise(t,146,821)
  p=(j-1)*.77
  put(at-.083+j*.046,paper*e,strength-j*.92,p)
 for wing in (-1,1):
  t=times(d); u=t/d
  chatter=np.maximum(sine(5.8*u-2.1*u*u+wing*.08),0.)**.86
  air=(noise(t,183,909)+.46*noise(t,1400,6800))
  track(at+.03,air*chatter*np.exp(-3.21*u)*np.minimum(76*t,1.),wing*.94*u**.54,strength-1.8)

def pinwheel(at,d,pitch,db,side):
 # Short blurred glints in place of a pitched arpeggio. Sparse below 3 kHz
 # to stay clear of the vocal during the unaccompanied sentence.
 for j in range(23):
  u=rnd.random()
  t=times(.29)
  hz=pitch*rnd.choice([1.,1.5,2.,2.5,3.])*rnd.uniform(.994,1.006)
  phase=hz*t
  twinkle=sine(phase)+.25*sine(phase*1.99)
  e=np.minimum(182*t,1.)*np.exp(-t*rnd.uniform(17,39))
  pan=np.clip(side*(2*u-1)+rnd.uniform(-.21,.21),-.96,.96)
  put(at+d*u,e*twinkle,db+2*np.sin(np.pi*u)-3*rnd.random(),pan)

# 0–43 s. Only the first opening and the 9 on the clock share the bore sound.
for i in range(5):
 at=i*.476
 if i:wind(at,.18,.21,-22,(-1)**i)
 tap(at,-18-i*.8,(i-2)*.2)
 impact(at,-14.4+i*.7,55,1.5)
wind(2.38,.44,1.43,-17);impact(2.38,-12.6,49.)
bore(5.23,.45,-17.5,1,325,5);impact(5.23,-17,49,2.5)
wind(9.02,.81,.67,-22,-1);impact(9.05,-17.7,49,2.4)
boomfest(9.13,5,-24)
# The horizontal pass peaks before the camera settles, followed by one lock.
whip(12.50,.84,-13.4,-1)
tap(12.782,-22,-.61);impact(12.86,-17,65.41,1.9)
# Pull the figures into six wires, then pluck the set from low D to F sharp.
breath(16.85,.67,-22,1,3860)
for j,hz in enumerate([73.42,110.,146.83,220.,293.66,369.99]):
 pluck(16.914+.018*j,hz,.31*(j-2.5),-23.5-.24*j)
impact(16.94,-16,55,1.92)
for j,(at,hz) in enumerate([(17.29,73.42),(17.91,110),(18.20,146.83),(18.48,196),(18.66,246.94),(18.79,293.66)]):
 pluck(at,hz,(j-2.5)*.34,-22.9 if j<3 else -25)
breath(19.54,.87,-20,-1,4200)
impact(19.55,-18,49,2.35)
# Ceramic tiles harden into one ball, then fall away to reveal the aircraft.
shards(23.62,1.51,-25.7,36,True,True)
retreat(23.38,1.28,-17.1,metal=True)
impact(24.24,-18,54.99,2.3)
for i in range(32):
 tap(19.6+6.4*rnd.random(),rnd.uniform(-38,-33),rnd.uniform(-.91,.91))
burst(27.05);impact(27.05,-15,41.2,1.92)
pinwheel(28.96,1.41,659.25,-34.,1)
whip(29.66,.65,-21.,1,1)
shards(29.94,.42,-31.,18,glass=True)
impact(29.94,-20,49,1.2)
whip(33.94,.78,-15.2,-.52,1)
burst(34.28,True);impact(34.28,-17,55,1.73)
retreat(37.95,1.34,-16.8,-1.21)
impact(38.61,-17.6,61.74,2.2)
fold(42.62,.62,-16.5)
impact(42.96,-18.3,41.2,1.8)

# Seven ticket faces, the torn stub and the spring dial.
for i,q in enumerate([.47,1.57,2.68,3.79,4.92,6.06,7.27]):
 at=42.96+q
 if i!=6:wind(at+.43,.25,.31,-23,(-1)**i)
 tap(at,-21,(-1)**i*.46);tap(at+.054,-29)
for i in range(13):
 tap(51.68+.383*i,-28,rnd.uniform(-.66,.66))
tear(51.62)
impact(51.62,-14,49.,2.52)
impact(55.97,-19,49.,1.74)
breath(61.97,3.39,-22,-1,2080)
for i,at in enumerate([58.58,59.45,60.32,60.75,61.19,61.40,61.62]):
 rib(at,189+i*21,(-1)**i*.8,-26+i*.76,1.1)
bore(62.05,.78,-17.8,1,355,10)
impact(62.05,-15,49.,2.86)
wind(66.3,1.02,.58,-23,-1)
# Orbit accelerating into a powered descent, then the three counter locks.
orbit(73.12,2.94,-15.1,-2.08)
breath(75.91,1.23,-18.5,1,2700)
impact(75.97,-13.8,46.25,2.53)
for j,at in enumerate([77.71,79.45,81.19]):
 wind(at-.033,.32+.07*j,.19+.03*j,-20,(-1)**j,.90)
 rib(at,317-j*46,(1-j)*.58,-20+j*.68,.82)
 impact(at,-18.7+j*.95,[61.74,49,46.25][j],1.14)
shards(83.04,.83,-20.8,34)
impact(83.36,-17.,46.25,1.74)
pinwheel(83.48,1.91,732.,-32.7,-1)
for j,at in enumerate([85.53,87.27]):
 shards(at,.43,-27.,12,True,True)
 tap(at,-23,(-1)**j*.54)
# Leave the concert's momentary stop intact before the first speaker hit.
retreat(88.52,1.13,-20.,.73)
impact(89.87,-13.6,46.25,2.3)

# Electric guitar, 138 BPM. Rapidly recede, pan into the canyon, break the
# array into two banks and freeze. The next two beats belong to the band.
wind(91.61,.74,.51,-23,1)
impact(93.35,-17.2,46.25,1.44)
retreat(93.61,.97,-17.7)
whip(95.49,.86,-15.1,-1)
breath(96.81,.67,-19.6,1,1950)
impact(96.82,-16,46.25,1.43)
impact(97.69,-16.8,55,1.22)
shards(97.69,.69,-22.,29)
burst(97.69,True)
rib(98.57,219.,.02,-21.4,1.82)
# Delayed counterclockwise arc, followed by reversed metal and an inhale.
orbit(99.17,1.28,-24.6,-.77)
shards(101.78,1.39,-20.8,27,True)
breath(102.78,1.08,-18.7,1,1490)
impact(102.91,-13.8,46.25,1.29);burst(102.91)
wind(103.49,.46,.38,-21,-1)
# Clear the centre for the solo line and pull the light points to one side.
glitter(103.97,.5,-31)
glitter(112.4,1.,-36)
pinwheel(119.16,1.02,830.61,-48.,1)
whip(119.94,1.36,-35.8,1,1)
glitter(120.69,.75,-38.2)
wind(126,2.42,1.22,-18,-1);impact(126,-16,55)

# Each large character crosses from the right. Use short dry sounds to avoid
# covering the slower vocal line. Back away and roll into a field of screens.
orbit(131.12,1.22,-19.8,.62)
impact(132.29,-20,41.2,1.63)
for j in range(6):
 at=132.29+.545*j
 whip(at+.23,.36-.012*j,-21.6+(j in (0,5))*1.3,-1,.12*j)
 tap(at,-25.7,-.29+.091*j)
retreat(135.68,1.11,-17.5)
whip(137.98,1.,-17.1,-.52)
impact(138.61,-15.9,41.2,2.46)
boomfest(138.83,5,-26)
shards(144.13,.86,-24.6,28,glass=True)
retreat(144.23,1.44,-17.9,.48)
impact(144.76,-17,46.25,2.4)
for at,lv in [(149.44,-21),(157.03,-16),(166.23,-16)]:
 wind(at,1.46,.7,lv-3,-1 if int(at)%2 else 1)
 impact(at,lv,41.203 if at<157 else 55.,4.6 if at>171 else 2.4)
boomfest(166.41,7,-22)

# On the last drum roll the camera skims the stands, snaps upwards, then
# faces the four folding banks. Keep the title hit louder than the assembly.
for j in range(3):
 whip(168.38+.63*j,.59-.057*j,-22.7+j*1.1,-1)
impact(169.38,-17.5,55.,1.85)
whip(170.47,.63,-18.6,-.49,1)
retreat(170.62,.83,-19.5)
for j,at in enumerate([171.03,171.47,171.92,172.44]):
 rib(at,[165,220,330,440][j],(-.88,-.28,.28,.88)[j],-19.8,.8)
 impact(at,-21.+j*.96,55.,.79)
orbit(172.42,.80,-16.,1.03)
shards(173.19,.59,-23.8,16,True)
impact(173.19,-12.9,55.,2.32)
for wing in (-1,1):
 rib(173.197,123.,wing*.77,-22.3,.64)
whip(174.13,.65,-17.6,1,.5)
whip(175.04,.57,-17.9,-1,.5)
retreat(175.69,.96,-17.0)
boomfest(175.65,3,-20.9)
for at,side in [(176.26,-.76),(176.45,.74)]:
 tap(at,-18.7,side)
 shards(at,.22,-25.2,9,glass=True)
breath(176.90,1.05,-18.6,1,4310)
impact(176.97,-11,55.,4.6)
glitter(177.8,.7937,-28)

# Matched reflections for all the non-diegetic accents.
t=times(2.8)
for ch in range(2):
 ir=noise(t,180,5700)*np.exp(-t*2.62)*np.clip((t-.053)*22,0,1)
 ir/=np.linalg.norm(ir)
 fx[:,ch]+=fftconvolve(fx[:,ch],ir)[:len(fx)]*.26

# Short, dry accents for the moving numerals. This last pass leaves both
# the generated room response and the random sequence of the show intact.
def countdown():
 # Match the original impact oscillator in phase. A brief second harmonic
 # carries the downbeat on small speakers without widening the sub.
 t=times(.45)
 # Open on a short octave underneath the stadium kick. End the extra
 # weight before the sustained low note in the concert recording.
 sub=sine(49*t+.5+.43*(1-np.exp(-52*t)))
 put(0,sub*np.exp(-14*t)*np.minimum(200*t,1)*np.clip((.164-t)*56,0,1),-16.5)
 for i,db in enumerate([-14.5,-16,-14.2,-14.6,-13.5,-11.4]):
  phase=(55 if i<5 else 49)*t+4.35*(1-np.exp(-20*t))+.055*sine(3.3*t)
  thump=sine(phase)+.39*sine(phase*2)+.19*sine(phase*3)
  env=np.minimum(t*210,1)*np.exp(-t*(15 if i==0 else 11))*np.minimum((.45-t)*40,1)
  put(i*.476,thump*env,db)

 # 5 to 4, a sheet of metal crosses the camera and locks in four steps.
 whip(.408,.244,-15.2,-1)
 for j,dt in enumerate([-.112,-.065,-.028,.002]):
  rib(.476+dt,465-69*j,.92-.61*j,-21+j*.74,1.56)
 # 4 to 3, one half-revolution and a pitching drop to a heavy stop.
 t=times(.228)
 u=t/.228
 phase=t*(453-204*u)
 fall=.51*noise(t,80,515)+noise(t,70,325)*sine(phase)+.48*sine(phase*.5)
 track(.724,fall*np.sin(np.pi*u**1.66)**1.3,.82*sine(.61*u-.22),-15.7)
 rib(.952,161,.1,-16,.79)
 # 3 to 2, accelerate round the head, then recede into the middle.
 orbit(1.167,.244,-16.3,1.18)
 retreat(1.395,.226,-18.)
 # 2 to 1, two independently excited plates close on the centre.
 t=times(.235)
 u=t/.235
 for side in [-1,1]:
  slide=noise(t,128,740)+.27*noise(t,1150,5300)
  track(1.669,slide*np.sin(np.pi*u**2.)**1.36,side*.96*(1.-u**3),-17)
  rib(1.904,222+side*30,side*.18,-18.8,1.24)
 # Release into the stadium, leaving the centre clear for the voices.
 t=times(.536)
 for side in [-1,1]:
  rush=noise(t,75,512)+.37*noise(t,745,3750)+.24*noise(t,4000,8600)*np.exp(-t*15)
  track(2.38,rush*np.minimum(188*t,1)*np.exp(-t*12),side*.98*(1-np.exp(-27*t)),-13.9)
 shards(2.38,.24,-25,13)
countdown()
combined=music+fx
peak=maximum_filter1d(abs(combined).max(axis=1),n(.05),mode='nearest')
gain=uniform_filter1d(np.minimum(1.,.816/np.maximum(.0001,peak)),n(.036),mode='nearest')
combined*=gain[:,None]
# Keep the first 103.79 seconds and the timing of the live performances.
# Shorten one sustained vowel and the ambience before the next pickup.
# Both stereo channels share the same joins at the native 44.1 kHz.
assert sr==44100 and len(combined)==n(187)
def splice(x,centre,skip,overlap,coherent):
 half=n(overlap/2)
 lo,hi=centre-half,centre+half
 phase=np.linspace(0,np.pi/2,hi-lo,dtype='f')[:,None]
 left,right=np.cos(phase),np.sin(phase)
 if coherent: left,right=left**2,right**2
 join=x[lo:hi]*left+x[lo+skip:hi+skip]*right
 return np.concatenate((x[:lo],join,x[hi+skip:]),axis=0)
# The two vocal windows have the same pitch and phase at this exact lag.
hold=92526
combined=splice(combined,n(108.575),hold,.072,True)
combined=splice(combined,n(112.92)-hold,n(3.4)-hold,.48,False)
# Roll the final crowd and guitar decay out under the end title.
combined=combined[:n(180)]
combined[-n(2.8):]*=np.cos(np.linspace(0,np.pi/2,n(2.8)))[:,None]**2

# Offline envelope analysis avoids a second audio clock on seeking.
def envelope(lo,hi):
 band=sosfilt(butter(3,[lo,hi],'bandpass',fs=sr,output='sos'),combined.mean(axis=1))
 return np.sqrt(np.mean(band.reshape(-1,sr//50)**2,axis=1))
bass=envelope(38,145);crack=envelope(1300,6300)
amps=np.minimum(1.,bass*5.8+crack*2.9)
onsets=np.maximum(0,amps-uniform_filter1d(amps,21))
cue=np.clip(gaussian_filter1d(.34*amps+1.47*onsets,.96),0,1)
(root/'src/pulse.json').write_text(json.dumps(list(map(int,np.round(cue*255))),separators=(',',':')))
print('peak gain',gain.min(),'seconds',len(combined)/sr)
subprocess.run(['ffmpeg','-hide_banner','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','aac','-b:a','288k','-movflags','+faststart','-metadata','title=五月天 5525 · 昨日重现',str(root/'assets/arena.m4a')],input=combined.astype('<f4').tobytes(),check=True)
from voices import analyze
analyze()
