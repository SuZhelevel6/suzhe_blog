export const vertex = `#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in float distanceAlong;
out vec3 N;
out vec2 P;
out float travel;
void main(){
  N=normal;
  travel=distanceAlong;
  P=pos.xy+vec2(104.,100.);
  gl_Position=vec4(P/vec2(780.,-330.)+vec2(-1.,1.),-pos.z/256.,1.);
}`

// The bright shoulder, transmitted circuit traces and glancing reflection are
// shaded in a single pass. Only the actual glass occupies the drawing buffer.
export const fragment = `#version 300 es
precision highp float;
in vec3 N;
in vec2 P;
in float travel;
uniform vec2 lamp;
uniform vec3 pulse;
uniform float night;
out vec4 pixel;
float spot(float x){ return exp(-x*x); }
float ramp(float x,float start,float width){return clamp(x-start,0.,width);}
float traces(vec2 p){
  float x=p.x;
  float y=329.-ramp(x,182.,56.)+ramp(x,435.,56.)+ramp(x,658.,56.)
      -ramp(x,951.,56.)-ramp(x,1177.,37.)+ramp(x,1290.,37.);
  float d=(p.y-y);
  return spot(d*.29)+.62*spot((d-14.)*.36)+.42*spot((d-28.)*.39)+.25*spot((d-42.)*.44);
}
void main(){
  vec3 n=normalize(N);
  if(n.z<0.) n=-n;
  vec3 R=reflect(vec3(0.,0.,-1.),n);
  float h=clamp(.52-.55*n.y-.24*n.x+.19*sin(P.x*.012+P.y*.01),0.,1.);
  float s=R.y+.34*R.x+.23*R.z+.08*sin(P.x*.012)+dot(lamp,vec2(.12,.21));
  float polish=.72*spot((s+.73)*7.)+.9*spot((s+.86)*35.)+.36*spot((s-.64)*30.);
  vec2 delta=lamp*vec2(1.35,1.)-(P-vec2(780.,330.))*.00045;
  vec2 light=R.xy-delta;
  float spec=1.5*spot((light.x+.38)*6.)*spot((light.y+.84)*6.)
            +spot((light.x-.53)*7.)*spot((light.y+.65)*16.);
  float rim=.61*spot((n.z-.31)*11.)+.58*spot((n.z-.1)*13.);
  float shade=.75*spot((n.y+.32*n.x-.57)*5.)+.48*spot((n.z-.49)*12.);
  float y=P.y+n.y*(54.+14.*n.z)+n.x*12.;
  float arc=.49*spot((y-398.-.12*(P.x-700.))*.08)+.23*spot((y-232.+.07*P.x)*.056);
  float core=clamp(.35+.47*h+.23*cos(4.1*n.y+n.x*1.2+P.x*.006)-.16*n.y-.72*shade-.38*pow(1.-n.z,2.),0.,1.);
  float spectral=spot((n.y+.4*n.x-.84)*11.)+.36*spot((n.z-.72)*20.);
  float hi=polish+rim+spec+arc+(.06+.16*h)*n.z;
  float v=core*mix(1.,.67,night);
  vec3 col=vec3(7.,41.,125.)+vec3(v*v*140.,v*147.,v*121.)
           +hi*vec3(217.,194.,124.)+spectral*vec3(54.,92.,106.)
           +.4*spot((s+.19)*17.)*vec3(26.,88.,120.);
  col=col*mix(1.,.91,night)-(1.-core)*shade*23.;
  vec2 bend=n.xy*(45.+33.*n.z);
  vec3 lines=vec3(traces(P-.967*bend),traces(P-bend),traces(P-1.034*bend));
  vec3 inside=mix(vec3(181.,222.,255.)-lines*vec3(138.,107.,76.),vec3(38.,76.,132.)+lines*135.,night);
  float transmission=(.74+.15*cos(P.x*.018+P.y*.028))*pow(n.z,4.);
  col=mix(col,inside+hi*45.,transmission)/255.;
  float gap=abs(travel-pulse.x)-pulse.y;
  float energy=pulse.z*(.91*spot(gap/61.)+.47*spot((gap+110.)/176.)+.42*spot((gap-26.)/12.));
  // Keep the reflected edges visible as the wave passes through the glass.
  vec3 lightColor=vec3(.18+.24*energy,1.15,1.92);
  vec3 response=1.-exp(-lightColor*energy*(.42+.82*n.z));
  col+=max(1.-col,vec3(0.))*response;
  pixel=vec4(col,1.);
}`
