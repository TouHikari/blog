export const screenVertex = `#version 300 es
void main(){
 vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(v*2.-1.,0,1);
}`

export const nebulaFragment = `#version 300 es
precision highp float;
uniform vec2 res,center,look;
uniform float t,p,beat,opening,run;
uniform sampler2D field;
out vec4 outColor;
float sat(float x){return clamp(x,0.,1.);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float tex(vec2 uv){return texture(field,uv).r;}
mat2 spin(float a){float x=cos(a),y=sin(a);return mat2(x,y,-y,x);}
vec3 ivory=vec3(1.,.915,.793);

vec3 inner(vec2 v){
 float progress=ss(.092,1.,p);
 vec2 a=v;
 a.x+=.125*a.y;
 a=spin(-.405+.16*progress+.035*sin(.171*t))*a;
 float depth=length(a);
 vec2 uv=a/(.36+depth);
 float fog=tex(uv*.53+vec2(.33,-.14-.0024*t));
 float fine=tex(uv*1.16-.003*t);
 float f2=tex(uv*.92+vec2(.87,.43));
 vec3 ice=vec3(.34,.622,.685),celadon=vec3(.36,.805,.758);
 vec3 steel=vec3(.239,.351,.412),silver=vec3(.811,.953,.954);
 vec3 vermilion=vec3(1.,.064,.019),coral=vec3(1.,.265,.097);
 vec3 tint=mix(steel,ice,ss(-.21,.42,-a.y+fog-.48));
 vec3 c=vec3(.014,.021,.026)+tint*max(.0,fog-.34)*.097;
 vec2 warp=vec2(fine-.5,f2-.5);
 a+=warp*.019*depth;
 float index=floor(run);
 float frac=run-index;
 float flare=0.;
 for(int i=0;i<12;i++){
  float j=float(i)-3.;
  float l=j+frac;
  float id=index-j;
  float s=.139*exp(.32*l);
  vec2 offset=vec2(.21*sin(id*.713),.138*cos(id*.88))*s;
  vec2 q=spin(.092*id+.31*sin(.56*id+t*.055))*(a-offset)/s;
  q.x+=q.y*.215;
  q*=vec2(.93,1.34);
  vec2 side=abs(q);
  float L=max(side.x,side.y);
  float edge=abs(L-1.);
  float screen=max(.00035,fwidth(L));
  float rim=exp(-edge/max(screen*.86,.0021));
  float facing=sat(.58+.45*q.x-.214*q.y);
  float fall=ss(-3.,-.5,l)*(1.-ss(7.,9.,l));
  float turn=.5+.5*sin(id*1.39+t*.169+.62*q.y-.12*q.x);
  float inc=pow(turn,3.)*.84+.18;
  float cut=ss(.53,.85,L)*(1.-ss(1.01,1.11,L));
  float face=exp(-edge*7.3);
  float fins=abs(fract(L*17.+.105*fog)-.5);
  float finsWidth=clamp(screen*12.,.028,.45);
  float etched=(1.-ss(.0,finsWidth,fins))*(1.-ss(.018,.049,screen))*cut;
  float corner=exp(-abs(side.x-side.y)*46.)*cut;
  float key=.13+.84*ss(.085,.83,abs(q.y+.31*q.x))+.21*facing;
  float edgeLight=.16+.59*fog*fog+.32*fine;
  float sideGlow=.39+.61*ss(-.54,.77,q.x-.4*q.y);
  vec3 white=mix(silver,ivory,.41*turn);
  vec3 refl=mix(steel,celadon,.67*pow(1.-turn,4.));
  vec3 pigment=mix(refl,white,.245+.49*inc);
  float red=ss(.48,.88,sin(id*2.15+1.16))*ss(-.71,.27,q.y-.29*q.x);
  float thin=exp(-abs(L-.926)/max(.0031,screen));
  float etch=(.035*face+.16*corner+.084*etched+.055*exp(-edge*23.));
  float intensity=(.22+.76*inc)*key*fall*(.33+.67*sideGlow);
  c+=intensity*edgeLight*(pigment*etch+white*rim*.49+tint*face*(.042+.2*inc)*f2);
  c+=fall*exp(-edge*3.47)*(.017+.1*inc)*key*refl*(.34+.64*fog);
  c+=fall*red*(vermilion*(.53*rim+.21*face+.122*etched+.059*exp(-3.1*edge))+coral*.39*thin)*(.67+.72*inc);
  float glint=exp(-abs(q.x-.25-.49*cos(id*1.62+t*.23))*11.)*rim;
  c+=mix(ice,white,facing)*fall*glint*(.15+.76*inc);
  flare+=corner*fall*inc*.067;
 }
 float axis=a.y-.335*a.x;
 float foglight=exp(-5.9*depth);
 float warm=exp(-11.*abs(axis))*exp(-3.7*abs(a.x));
 c+=tint*pow(fog,3.)*.093+silver*(.033+.22*flare)*foglight;
 c+=steel*.24*exp(-abs(a.y+.49*a.x)*6.3)*fog*ss(.16,.73,depth);
 c+=vermilion*(.66*warm+.23*foglight)*(.42+fog*.82);
 c+=mix(coral,ivory,.29)*exp(-depth*17.)*(.49+.113*beat)+ivory*exp(-depth*65.)*(.73+.23*beat);
 return c;
}

void main(){
 vec2 xy=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
 vec2 q=(xy-center)/min(res.x,res.y);
 float glide=1.-ss(.29,.72,p);
 float aspect=res.x/res.y;
 vec2 plane=spin(.612+.094*glide+.017*sin(t*.223))*q;
 float edge=abs(plane.y+.018*sin(plane.x*7.+.55*t)*glide)+.238*abs(plane.x);
 float front=mix(-.06,.87+.22*max(aspect,1./aspect),opening*opening);
 float spread=.047+.33*opening;
 float through=ss(.052,.234,p)*(1.-ss(front-spread,front+spread,edge));
 float alpha=mix(through,1.,ss(.318,.619,p));
 if(alpha<.001){outColor=vec4(0.);return;}
 float scale=.42+.58*ss(.106,.655,p);
 vec2 at=q/scale;
 at-=look*(.009+.015*ss(.24,.76,p))*ss(.0,.48,length(at));
 at=spin(glide*.29)*at;
 vec3 c=inner(at);
 float lip=through*(1.-through)*glide;
 c+=lip*mix(vec3(.33,.62,.633),ivory,ss(-.74,.8,plane.x))*(.26+.48*abs(plane.x));
 c=1.-exp(-max(vec3(0.),c*vec3(1.04,1.005,1.01)));
 outColor=vec4(c,alpha);
}
`

export const waveVertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 coord;
uniform vec2 pointer, size, heart;
uniform float time, progress;
uniform int sheet;
out vec2 uv;
out vec3 pos;
out vec3 norm;
out float energy;
const float PI=3.14159265;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float bell(float v){return exp(-v*v);}
vec3 signal(vec2 st){
 float A=size.x/size.y, narrow=1.-smoothstep(.74,1.21,A);
 float l=float(sheet),v=st.y*2.-1.,a=(st.x-.5)*3.55;
 float s=progress,d=smoothstep(.015,.394,s);
 float t=time*.223+.28+1.5*d;
 float pin=abs(a);
 float opening=smoothstep(.0,.345,pin);
 float sizeFold=.033+.383*bell((a-.44)*2.57)+.090*bell((a+.364)*3.8);
 float width=sizeFold*(.043+.957*opening);
 float twist=5.12*a-1.425+.31*sin(t)+.062*sin(11.*a+t*.43)+.548*v+.48*l;
 float f=v*(1.+.142*cos(3.2*a-1.17*t));
 vec2 crossSection=vec2(f,.49*(1.-f*f)*sin(4.34*a+1.24*v+t*.501)+.086*sin(7.*a+4.74*v+t));
 crossSection=rotate(twist)*crossSection;
 float wave=.182*sin(3.65*a+.25*sin(t*.82))-.182*sin(.25*sin(t*.82))+.083*a;
 vec3 p=vec3(a,wave,.085*sin(3.4*a+t*.4)*opening);
 p.yz+=width*crossSection;
 p.x+=width*(.405*v+.247*crossSection.y);
 p.y+=opening*(.077*bell((a-.399)*3.2)*sin(6.*a+3.*v+t)-.042*l);
 if(sheet==1){
  p.y-=opening*.136*sin(a*4.+v+.131*t);
  p.z-=.23*opening;
  p.x+=.057*v*opening;
 }else if(sheet>=2){
  float front=l-2.;
  p.x=a+.091*opening*sin(4.*a+v+t*.52);
  p.y=(.078-front*.208)*sin(4.3*a+.7*t)*opening+.073*a
      +opening*(v*.14*cos(5.7*a+.4*t+front)+.089*front-.128);
  p.z=opening*((.19+.083*front)*sin(5.*a+v+front+t*.58)-.56+.96*front);
 }
 p.y-=.037*opening*bell((a+.7)*2.4);
 p.xy*=vec2(mix(max(.76,A/1.93),max(.392,A*.79),narrow),mix(.86,.57,narrow));
 p.y-=narrow*p.x*.042;
 p.z*=1.-.23*narrow;
 float steer=pointer.x*.116+.278*d;
 p.xz=rotate(steer)*p.xz;
 p.yz=rotate(.09*pointer.y+.29*d)*p.yz;
 p.xy=rotate(.117*sin(d*PI)-.044*pointer.x)*p.xy;
 float lift=1./max(.093,1.-.88*d);
 p.xy*=lift;
 p.xy+=vec2(.067,-.073)*pointer*p.z*lift;
 p.z*=.86+.87*d;
 return p;
}
void main(){
 uv=coord;
 vec3 p=signal(coord);
 vec3 u=signal(coord+vec2(.00024,0.))-p;
 vec3 v=signal(coord+vec2(0.,.00024))-p;
 norm=normalize(cross(u,v)+vec3(0.,0.,1e-16));
 energy=sheet==0?1.02:sheet==1?.42:sheet==2?.114:.146;
 pos=p;
 float w=max(.28,1.-p.z*.685);
 vec2 origin=heart*2.-1.;
 gl_Position=vec4(p.x*2.*size.y/size.x+w*origin.x,p.y*2.+w*origin.y,0.,w);
}
`

export const waveFragment = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 size, pointer;
uniform float time, progress;
uniform int sheet;
in vec2 uv;
in vec3 pos;
in vec3 norm;
in float energy;
out vec4 outColor;

float sq(float x){return x*x;}
float peak(float k,float at,float width){return exp(-sq((k-at)/width));}
float strokes(float x,float w){
 float d=max(fwidth(x),.00007);
 return (1.-smoothstep(0.,w*d,abs(fract(x+.5)-.5)))*(1.-smoothstep(.37,.83,d));
}
void main(){
 float u=uv.x,v=uv.y,side=min(v,1.-v)/max(fwidth(v),.000001);
 float sec=time*.162,l=float(sheet),a=(u-.5)*3.55;
 vec3 N=normalize(norm),V=normalize(vec3(-pos.xy,1.72-pos.z));
 vec3 R=reflect(-V,N);
 float cosine=clamp(abs(dot(N,V)),0.,1.);
 float view=R.y*.6-R.x*.5+R.z*.22+.053*pointer.x;
 float rim=pow(1.-cosine,3.);
 float fold=pow(1.-cosine,15.);
 float lightBox=peak(view,.34,.165)+.51*peak(view,-.631,.125);
 float edgeFlash=peak(view,.34,.024)+.88*peak(view,-.605,.016);
 float modulate=.64+.36*sq(sin(9.3*u+v*.58+.57*sec));
 float lamp=.22+.64*modulate+.37*sin(3.*v+u*21.-.3*sec)*sin(12.8*u+v);
 float k=(126.+22.*l)*(v+.037*sin(6.*v+17.*u+.5*sec))+.52*sin(4.*v+8.*u+sec);
 float thread=strokes(k,.86),hatch=strokes(k*.125,1.32),etching=strokes(k*2.46+.36*sin(u*38.+sec),1.);
 float stripes=.36+.64*sq(sin(17.*v+7.*u-sec*.4));
 float silhouette=exp(-side*1.23),penumbra=exp(-side*.095);
 vec3 nickel=vec3(.524,.697,.768),silver=vec3(.918,.966,.94);
 vec3 tin=mix(nickel,silver,.39+.34*cos(7.*u+v*4.-sec));
 vec3 red=vec3(1.,.087,.026),hot=vec3(1.,.405,.183);
 float band=.675+.093*sin(a*4.25-.71*sec)+.039*cos(.65*sec+3.*v);
 float pulse=peak(fract(abs(a)*.93+time*.071+.11*v),.52,.057);
 float copper=sheet==0?peak(v,band,.122):sheet==1?peak(v,.11,.106):.06;
 float glint=peak(v,band,.0075)+peak(v,band+.067,.0034);
 float stripe=copper*(.83+.17*cos(6.*a+sec));
 float under=peak(a,-.229,.246);
 float dye=clamp(.94*stripe+under*(.37+.32*(1.-v))+.29*peak(a,0.,.11),0.,1.);
 vec3 alloy=mix(tin,red,dye);
 float phase=R.z*.58+R.x*.22-.42*R.y+.087*pointer.x+.12*sin(7.*v+sec);
 vec3 split=mix(vec3(.068,.69,.778),vec3(.77,.997,.52),smoothstep(-.18,.7,phase));
 vec3 film=mix(alloy,split,.64*lightBox*peak(phase,.21,.47)*(1.-dye));
 vec3 light=film*(.011+.093*rim+.071*lightBox);
 light+=alloy*(.048+.15*rim+.112*lightBox)*(.28+.72*stripes)*(1.47*thread+.35*hatch+.36*etching);
 light+=mix(film,silver,.21)*(.21*edgeFlash+.54*fold)*(.36+.64*stripes);
 light+=mix(alloy,silver,.54)*(silhouette*1.36+penumbra*.106)*(.33+1.04*modulate+.4*lightBox);
 light+=split*peak(side,2.63,.97)*.119*(1.-dye);
 light+=red*stripe*(.16+.25*thread+.55*fold+.47*lightBox);
 if(sheet==0) light+=mix(red,hot,pulse)*glint*(.47+.44*lightBox+.37*rim);
 light+=mix(silver,hot,dye)*pulse*(.03+thread*.18+.26*strokes(28.*v,.97));
 light*=energy*max(.23,lamp)*(.88+.4*pos.z)*smoothstep(0.,.106,min(u,1.-u));
 light*=mix(1.,.7,smoothstep(.03,.44,progress));
 outColor=vec4(light,1.);
}
`

export const bloomFragment = `#version 300 es
precision highp float;
uniform vec2 size,pointer,heart;
uniform sampler2D plate;
uniform float time,progress;
out vec4 color;
float sq(float x){return x*x;}
void main(){
 vec2 coord=gl_FragCoord.xy/size;
 float aspect=size.x/size.y;
 float mobile=1.-smoothstep(.74,1.21,aspect);
 vec2 q=(coord-heart)*vec2(aspect,1.);
 vec2 mouse=pointer*.5+.5;
 vec2 to=(coord-mouse)*vec2(aspect,1.);
 float d=smoothstep(.013,.384,progress);
 float focus=exp(-dot(to,to)*42.)*smoothstep(.03,.63,length(pointer))*(1.-d);
 vec2 uv=coord-(coord-mouse)*.128*focus;
 float l=length(q);
 vec2 shift=(vec2(.65,.1)+q*1.23+pointer*.28)/size*(.61+1.54*d)+.0064*to*focus;
 vec3 rays=vec3(textureLod(plate,uv-shift,0.).r,textureLod(plate,uv,0.).g,textureLod(plate,uv+shift,0.).b);
 vec3 blur=textureLod(plate,uv,1.85).rgb*.29+textureLod(plate,uv,3.9).rgb*.41+textureLod(plate,uv,6.3).rgb*.22+textureLod(plate,uv,8.).rgb*.18;
 vec3 col=rays*2.11+blur*.932;

 float flash=.5+.5*sin(time*1.52+.18*sin(time*.83));
 float streak=exp(-abs(q.y)*537.)*exp(-abs(q.x)*8.5);
 col*=mix(vec3(1.,.38,.19),vec3(1.),smoothstep(.006,.179,l));
 col+=vec3(1.,.201,.072)*(.15*exp(-l*11.)+.75*exp(-l*63.)+.48*streak)*(.77+.23*flash);
 vec3 bg=vec3(.015,.022,.025)+vec3(.017,.032,.042)*exp(-sq((q.y-.154)*3.1)-sq((q.x-.27)*2.34));
 float scan=.988+.012*sin(coord.y*size.y*2.13);
 color=vec4((1.-exp(-col*1.44))*scan+bg,1.);
}
`
