// Solo lo que usa el juego: así three.js queda en un único archivo que funciona sin servidor.
export {
  WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera, OrthographicCamera, Group, Object3D, Mesh, SkinnedMesh, InstancedMesh, Points, Bone, Skeleton, Sprite, SpriteMaterial,
  BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, Color, Vector2, Vector3, Vector4, Matrix3, Matrix4, Quaternion, Euler, Box3, Sphere, Plane, Raycaster, Fog,
  AnimationMixer, AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack, LoopOnce, LoopRepeat, MeshStandardMaterial, MeshLambertMaterial, MeshBasicMaterial, RawShaderMaterial, DataUtils, ShaderMaterial, ShaderChunk, UniformsUtils, UniformsLib,
  CanvasTexture, DataTexture, Texture, DepthTexture, DirectionalLight, HemisphereLight, AmbientLight, PointLight, PMREMGenerator,
  PlaneGeometry, BoxGeometry, SphereGeometry, IcosahedronGeometry, OctahedronGeometry, DodecahedronGeometry, TetrahedronGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, RingGeometry, CircleGeometry, LatheGeometry, TubeGeometry, CatmullRomCurve3, Shape, ShapeGeometry, ExtrudeGeometry,
  AdditiveBlending, NormalBlending, MultiplyBlending, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, FrontSide, BackSide, DoubleSide, RepeatWrapping, ClampToEdgeWrapping, LinearFilter, NearestFilter, LinearMipmapLinearFilter, HalfFloatType, UnsignedByteType, FloatType, RGBAFormat, RedFormat, RGFormat, DepthFormat,
  SRGBColorSpace, LinearSRGBColorSpace, NoColorSpace, NoToneMapping, NeutralToneMapping, CustomToneMapping, PCFSoftShadowMap, PCFShadowMap, DynamicDrawUsage, MathUtils, EquirectangularReflectionMapping,
} from 'three';
export { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
