# Custom Blender 3D Character Models

The landing page 3D environment (`components/landing/Scene3D.tsx`) is built with **Three.js / React Three Fiber**, **GSAP**, and **ScrollTrigger**.

To swap in your own custom character model and baked animations from **Blender**:

1. Export your character from Blender as **glTF 2.0 (`.glb`)**:
   - Format: `glTF Binary (.glb)`
   - Include: `Selected Objects`, `Armature`, `Animation` (with `NLA Strips` or `Actions`)
   - Compression: Optional Draco compression
2. Place the exported file at:
   - `public/models/character.glb`
3. In `components/landing/Scene3D.tsx`, replace the procedural `<group ref={characterRef}>` with `@react-three/drei`'s `useGLTF("/models/character.glb")` + `useAnimations(animations, groupRef)` to trigger your Blender animation clips with GSAP `ScrollTrigger`.
