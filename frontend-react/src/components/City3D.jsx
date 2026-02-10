import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, Environment, ContactShadows, BakeShadows } from '@react-three/drei';
import * as THREE from 'three';

function Model({ data }) {
    const { scene } = useGLTF('/kota.glb');
    const ref = useRef(null);
    const yawRef = useRef(0);
    const filteredXRef = useRef(0);
    const neutralXRef = useRef(null);
    const model = useMemo(() => {
        const cloned = scene.clone(true);
        cloned.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                // Enhance materials for better rendering
                if (child.material) {
                    const mat = child.material;
                    mat.envMapIntensity = 1.2;
                    mat.needsUpdate = true;
                }
            }
        });
        return cloned;
    }, [scene]);

    const bounds = useMemo(() => {
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        return { size, center, minY: box.min.y };
    }, [model]);

    const fitHeight = 6.2;
    const maxDim = Math.max(bounds.size.x, bounds.size.y, bounds.size.z, 0.001);
    const uniformScale = fitHeight / maxDim;
    const horizontalAxis = 'ay';
    const invertAxis = true;

    useFrame((_, delta) => {
        if (!ref.current) return;

        const axisValue = horizontalAxis === 'ay' ? (data.ay ?? 0) : (data.ax ?? 0);
        const rawX = THREE.MathUtils.clamp(invertAxis ? -axisValue : axisValue, -2, 2);
        if (neutralXRef.current === null) neutralXRef.current = rawX;

        const neutralX = neutralXRef.current ?? 0;
        const centeredX = rawX - neutralX;

        if (Math.abs(centeredX) < 0.04) {
            neutralXRef.current = THREE.MathUtils.damp(neutralX, rawX, 0.8, delta);
        }

        filteredXRef.current = THREE.MathUtils.damp(filteredXRef.current, centeredX, 10, delta);

        const normalized = THREE.MathUtils.clamp(filteredXRef.current / 1.2, -1, 1);
        const deadzone = 0.12;
        const activeInput = Math.abs(normalized) < deadzone
            ? 0
            : Math.sign(normalized) * ((Math.abs(normalized) - deadzone) / (1 - deadzone));

        const yawSpeed = activeInput * 2.2;
        yawRef.current += yawSpeed * delta;
        yawRef.current = THREE.MathUtils.euclideanModulo(yawRef.current + Math.PI, Math.PI * 2) - Math.PI;

        ref.current.rotation.x = 0;
        ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, yawRef.current, 12, delta);
        ref.current.rotation.z = 0;
    });

    return (
        <group ref={ref}>
            <primitive
                object={model}
                scale={[uniformScale, uniformScale, uniformScale]}
                position={[-bounds.center.x * uniformScale, -bounds.minY * uniformScale, -bounds.center.z * uniformScale]}
            />
            {/* Contact shadows inside rotating group so they follow model rotation */}
            <ContactShadows
                position={[0, -0.01, 0]}
                opacity={0.5}
                scale={14}
                blur={2.5}
                far={6}
            />
            {/* Ground plane also inside group */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
                <circleGeometry args={[7, 64]} />
                <meshStandardMaterial color="#e2e8f0" transparent opacity={0.3} roughness={1} />
            </mesh>
        </group>
    );
}

export function City3D({ data }) {
    return (
        <div className="w-full h-96 bg-white rounded-3xl overflow-hidden shadow-2xl relative border border-slate-200">
            <div className="absolute top-4 left-4 z-10 bg-slate-800/80 backdrop-blur-md px-3 py-1 rounded-full border border-slate-600">
                <p className="text-xs text-white font-bold uppercase tracking-widest flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse"></span>
                    City Preview
                </p>
            </div>

            <Canvas
                shadows
                dpr={[1, 2]}
                camera={{ fov: 42, position: [6, 3.5, 0], near: 0.1, far: 100 }}
                onCreated={({ gl, camera }) => {
                    camera.lookAt(0, 2, 0);
                    gl.toneMapping = THREE.ACESFilmicToneMapping;
                    gl.toneMappingExposure = 1.1;
                    gl.outputColorSpace = THREE.SRGBColorSpace;
                }}
            >
                <Environment preset="city" />

                <directionalLight
                    position={[8, 12, 5]}
                    intensity={2.5}
                    castShadow
                    shadow-mapSize-width={2048}
                    shadow-mapSize-height={2048}
                    shadow-camera-far={30}
                    shadow-camera-left={-8}
                    shadow-camera-right={8}
                    shadow-camera-top={8}
                    shadow-camera-bottom={-8}
                    shadow-bias={-0.0005}
                />
                <directionalLight position={[-5, 6, -3]} intensity={0.6} />
                <directionalLight position={[-3, 4, -8]} intensity={0.4} color="#b0c4de" />
                <ambientLight intensity={0.3} />

                <Model data={data} />
            </Canvas>
        </div>
    );
}
