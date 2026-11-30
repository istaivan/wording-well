// TECHNIQUE: object-space coordinates keep the quiet halo attached to the floor.
varying vec2 sealPosition;
void main(){sealPosition=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
