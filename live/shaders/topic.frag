// TECHNIQUE: angular modulation pulses the quiet ring without allocating meshes.
uniform float phase;
uniform vec3 tint;
varying vec2 sealPosition;
void main(){float a=atan(sealPosition.y,sealPosition.x);float light=0.09+0.09*(0.5+0.5*sin(a*12.0+phase));gl_FragColor=vec4(tint,light);}
