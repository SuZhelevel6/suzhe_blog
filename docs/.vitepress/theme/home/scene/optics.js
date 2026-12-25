// Shared screen-space light direction. Only the illuminated surfaces are visible.

const uniforms = `#version 300 es
precision highp float;
uniform vec2 viewSize;
uniform vec2 lamp;
uniform vec2 frame; // dark theme weight and scroll in screens
float gauss(float n){return exp(-n*n);}
`
const full = `#version 300 es
out vec2 coord;
void main(){
  coord=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(coord*2.-1.,0.,1.);
}`
// Static field. Only the material shader below receives the pointer.
const environment = `#version 300 es
precision highp float;
in vec2 coord;
uniform vec2 viewSize;
uniform float night;
out vec4 pixel;
void main(){
  float y=1.-coord.y;
  vec3 day=mix(vec3(.751,.859,.978),vec3(.957,.978,.998),smoothstep(-.25,1.05,y));
  vec3 deep=mix(vec3(.024,.044,.084),vec3(.062,.112,.216),smoothstep(-.18,1.24,y));
  vec3 col=mix(day,deep,night);
  // The same fine rules are visible through the refractive strokes.
  float edge=clamp(viewSize.x*.055,24.,115.);
  if(viewSize.x<650.)edge=viewSize.x*.057;
  float cell=(viewSize.x-2.*edge)/3.;
  float offset=(coord.x*viewSize.x-edge)/cell;
  float rule=abs(fract(offset+.5)-.5)*cell;
  float grid=(1.-smoothstep(.15,.9,rule))*smoothstep(.14,.22,y)*(1.-smoothstep(.75,.87,y));
  col+=mix(-.048,.05,night)*grid;
  col+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.004;
  pixel=vec4(col,1.);
}`
const copy = `#version 300 es
precision highp float;
in vec2 coord;
uniform sampler2D image;
out vec4 pixel;
void main(){pixel=texture(image,coord);}
`
// Fit the lens kernel in screen space. The ray width is constant near a
// bright centre; its envelope tapers smoothly rather than repeating glints.
const flare = `#version 300 es
precision highp float;
in vec2 coord;
uniform sampler2D image;
uniform vec2 span;
uniform float gain;
out vec4 pixel;
float lightAt(vec2 pt,float lod){
  return textureLod(image,pt,lod).r;
}
float ray(vec2 axis){
  float light=0.;
  for(int i=1;i<=18;++i){
    float x=float(i);
    vec2 stepUV=span*axis*x*1.29;
    float d=lightAt(coord+stepUV,.65)+lightAt(coord-stepUV,.65);
    light+=d*(1.-smoothstep(2.,19.,x))/(1.+.13*x);
  }
  return light;
}
void main(){
  if(lightAt(coord,5.)<.0002){pixel=vec4(0.);return;}
  float streak=ray(vec2(0.,1.))+ray(vec2(.8660254,.5))+ray(vec2(-.8660254,.5));
  float bloom=lightAt(coord,2.6)*.56+lightAt(coord,3.55)*.86+lightAt(coord,4.45)*.58;
  pixel=vec4(gain*(vec3(1.,.96,.93)*streak*.164+vec3(1.,.94,.97)*bloom),0.);
}`
const mesh =
  uniforms +
  `
in vec3 pos;
in vec3 normal;
uniform mat3 basis;
uniform vec3 origin;
uniform vec4 placement;
out vec3 N;
out vec3 P;
out float localY;
void main(){
  vec3 q=basis*(pos-origin)*placement.w;
  N=basis*normal;
  localY=clamp((pos.y-29.)/382.,0.,1.);
  P=vec3(placement.xy+q.xy,q.z);
  gl_Position=vec4((P.xy/viewSize*2.-1.)*vec2(1.,-1.),-(q.z+placement.z)/1200.,1.);
}`
const surface =
  uniforms +
  `
in vec3 N;
in vec3 P;
in float localY;
out vec4 pixel;
uniform vec3 enamel;
uniform sampler2D image;
uniform float wordWidth;

// The core transmits the scene. At a glancing angle more light is
// reflected, and objects behind the glass disperse and blur a little.
vec3 transmit(vec2 uv,vec2 bend,float focus) {
  vec3 color=vec3(0.);
  for(int i=0;i<5;++i){
    float distanceScale=1.+(float(i)-2.)*focus;
    vec2 offset=bend*distanceScale;
    color+=vec3(texture(image,uv+offset*.961).r,
                texture(image,uv+offset).g,
                texture(image,uv+offset*1.042).b);
  }
  return color*.20;
}
void main(){
  vec3 V=normalize(vec3((.5*viewSize-P.xy)*.09,800.));
  vec3 n=normalize(N);
  if(dot(n,V)<0.) n=-n;
  vec3 R=reflect(-V,n);
  float facing=clamp(dot(n,V),0.,1.),rim=1.-facing;
  float night=frame.x;
  vec2 delta=lamp*viewSize-P.xy;
  vec3 L=normalize(vec3(delta,.265*wordWidth-.32*P.z));
  float ndl=max(0.,dot(n,L));
  float spec=clamp(dot(R,L),0.,1.);

  #ifdef CHARM
    float light=.45+.48*dot(n,normalize(vec3(-.4,-.65,.92)));
    vec3 col=enamel*(light+.25*ndl)+vec3(.24,.33,.47)*pow(rim,1.6);
    col+=.39*gauss((R.y+.26*R.x+.51)*7.)+.13*gauss((R.x-.3)*9.);
    col=mix(col,vec3(.08,.19,.47),night*.24)+vec3(.79,.9,1.)*pow(spec,24.);
    pixel=vec4(col,1.);
  #else
    // Only reflected light contributes to the six rays. A white background
    // or light-colored object seen through the lettering cannot trigger one.
    float direct=pow(spec,86.);
    float hot=direct*(.85+.15*ndl);
    float curvature=length(cross(dFdx(n),dFdy(n)));
    float polish=.42+.58*smoothstep(.16,1.55,curvature*wordWidth*wordWidth*.004);
    #ifdef GLINT
      pixel=vec4(vec3(smoothstep(.19,.86,hot)*polish),1.);
    #else
      vec2 uv=vec2(P.x/viewSize.x,1.-P.y/viewSize.y);
      vec3 T=refract(-V,n,1./1.46);
      float depth=.26+.77*pow(facing,.73);
      vec2 bend=T.xy*vec2(1.,-1.)*(wordWidth/viewSize)*(.075+.078*rim);
      vec3 glass=transmit(uv,bend,.009+.042*rim);
      // Transmission can absorb light but never add blue to a dark backdrop.
      float height=localY-.067*n.y+.032*n.x;
      float f=smoothstep(.015,.996,height);
      vec3 absorption=mix(vec3(.275,.176,.083),vec3(.097,.088,.077),f);
      vec3 col=glass*exp(-absorption*depth*mix(1.,.34,night));

      // Broad, neutral reflections on the shoulders preserve a clear centre.
      float fresnel=.039+.87*pow(rim,2.32);
      vec3 sky=mix(vec3(.57,.67,.80),vec3(.41,.48,.58),night);
      float top=smoothstep(-.84,.82,-n.y-n.x*.51);
      vec3 studio=mix(sky*.7,vec3(.925,.963,1.),top);
      col=mix(col,studio,fresnel);
      col+=mix(vec3(.068,.073,.082),vec3(.155,.173,.196),night)*top*rim;
      col-=vec3(.075,.071,.064)*smoothstep(-.18,.86,n.y+n.x*.40)*(.85-.73*night);
      col-=vec3(.05,.044,.036)*gauss((facing-.36)*4.8)*(.78-.6*ndl);
      float grazing=pow(1.-facing,1.8)*smoothstep(-.16,.9,dot(n,L));
      col+=vec3(.23,.256,.30)*grazing;
      // Catch a little sky on the unlit rim without lifting the front face.
      float returnLight=night*(1.-top)*pow(rim,1.5);
      col+=vec3(.118,.145,.188)*returnLight;

      // A soft polish lobe plus isolated sharp peaks, with no outline bands.
      // Keep the highlights on broad strokes small enough that long, straight
      // runs do not become bands of white at grazing incidence.
      float sheen=(.105*pow(spec,8.)+.26*pow(spec,34.)+1.24*hot)*polish;
      col+=vec3(1.,.984,.974)*sheen;
      col+=vec3(.051,.056,.062)*ndl*(.25+rim);
      col+=gauss((R.y+.6*R.x+.63)*3.1)*mix(vec3(.046,.046,.048),vec3(.048,.054,.067),night);
      pixel=vec4(col,1.);
    #endif
  #endif
}`
const variant = (name) =>
  surface.replace('precision highp float;', '#define ' + name + '\nprecision highp float;')
export const opticalPasses = {
  full,
  environment,
  copy,
  mesh,
  surface,
  flare,
  charms: variant('CHARM'),
  glint: variant('GLINT'),
}
