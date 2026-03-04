/**
 * ──────────────────────────────────────────────────────────
 *  Terravo · 3D Paddy Plant  (plant3d.js)
 *  Procedural Three.js — no external assets
 *  Requires: Three.js r160+ via CDN (module or global)
 * ──────────────────────────────────────────────────────────
 */
(function () {
    'use strict';

    /* ── Wait for Three.js to be available ── */
    function bootstrap() {
        if (typeof THREE === 'undefined') {
            setTimeout(bootstrap, 50);
            return;
        }
        initPlant3D();
    }

    function initPlant3D() {
        const container = document.getElementById('plantScene');
        if (!container) return;

        /* ── Remove old SVG and chips ── */
        const oldSvg = container.querySelector('svg');
        if (oldSvg) oldSvg.remove();
        container.querySelectorAll('.float-chip').forEach(c => c.remove());

        /* ── SIZES ── */
        let W = container.clientWidth || 400;
        let H = container.clientHeight || 340;

        /* ── RENDERER ── */
        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'low-power'
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(W, H);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.setClearColor(0x000000, 0);

        const canvas = renderer.domElement;
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:2;border-radius:14px;pointer-events:auto;';
        container.appendChild(canvas);

        /* Re‑add float chips on top */
        ['💧 74%|55%|4%|fc-moisture', '☀️ Good|22%|4%|fc-light|right', 'pH 6.8|70%|6%|fc-ph|right'].forEach(d => {
            const [txt, top, side, cls, isRight] = d.split('|');
            const el = document.createElement('div');
            el.className = `float-chip ${cls}`;
            el.textContent = txt;
            el.style.top = top;
            if (isRight) el.style.right = side; else el.style.left = side;
            el.style.zIndex = '5';
            container.appendChild(el);
        });

        /* ── SCENE ── */
        const scene = new THREE.Scene();

        /* ── CAMERA ── */
        const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 100);
        camera.position.set(0, 2.8, 6.5);
        camera.lookAt(0, 2.2, 0);

        /* ── LIGHTS ── */
        const ambient = new THREE.AmbientLight(0xc8f0d0, 1.4);
        scene.add(ambient);

        const sun = new THREE.DirectionalLight(0xfff5e0, 2.2);
        sun.position.set(3, 8, 4);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.near = 0.5;
        sun.shadow.camera.far = 30;
        sun.shadow.camera.left = -4;
        sun.shadow.camera.right = 4;
        sun.shadow.camera.top = 8;
        sun.shadow.camera.bottom = -2;
        sun.shadow.bias = -0.001;
        scene.add(sun);

        const fill = new THREE.DirectionalLight(0xa0d8ef, 0.6);
        fill.position.set(-4, 4, -2);
        scene.add(fill);

        const rimLight = new THREE.DirectionalLight(0xd4edda, 0.5);
        rimLight.position.set(0, 2, -6);
        scene.add(rimLight);

        /* ── MATERIALS ── */
        const stemMat = new THREE.MeshStandardMaterial({
            color: 0x3a8f4c,
            roughness: 0.55,
            metalness: 0.04,
            side: THREE.FrontSide
        });

        const leafMatTop = new THREE.MeshStandardMaterial({
            color: 0x4db864,
            roughness: 0.45,
            metalness: 0.06,
            side: THREE.FrontSide
        });

        const leafMatBot = new THREE.MeshStandardMaterial({
            color: 0x2c7a3e,
            roughness: 0.55,
            metalness: 0.04,
            side: THREE.BackSide
        });

        const panicleRachisMat = new THREE.MeshStandardMaterial({
            color: 0xb8860b,
            roughness: 0.5,
            metalness: 0.08
        });

        const grainMatRipe = new THREE.MeshStandardMaterial({
            color: 0xe8c84a,
            roughness: 0.35,
            metalness: 0.12
        });

        const grainMatMilky = new THREE.MeshStandardMaterial({
            color: 0xf5e09a,
            roughness: 0.3,
            metalness: 0.08
        });

        const soilMat = new THREE.MeshStandardMaterial({
            color: 0x5c3310,
            roughness: 0.95,
            metalness: 0
        });

        /* ── SOIL ELLIPSE ── */
        const soilGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.12, 32, 1);
        const soil = new THREE.Mesh(soilGeo, soilMat);
        soil.position.set(0, 0, 0);
        soil.receiveShadow = true;
        scene.add(soil);

        /* ── HELPERS ── */
        function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

        /**
         * Build a CatmullRom tube culm
         * @param {THREE.Vector3[]} pts  control points
         * @param {number} baseR  base radius
         * @param {number} tipR   tip radius
         */
        function buildCulm(pts, baseR, tipR) {
            const curve = new THREE.CatmullRomCurve3(pts);
            const segs = 28;
            const frames = curve.computeFrenetFrames(segs, false);
            const positions = [];
            const normals = [];
            const uvs = [];
            const indices = [];
            const radialSegs = 8;

            for (let i = 0; i <= segs; i++) {
                const t = i / segs;
                const pt = curve.getPoint(t);
                const r = THREE.MathUtils.lerp(baseR, tipR, t);
                const N = frames.normals[Math.min(i, segs - 1)];
                const B = frames.binormals[Math.min(i, segs - 1)];
                for (let j = 0; j <= radialSegs; j++) {
                    const angle = (j / radialSegs) * Math.PI * 2;
                    const sin = Math.sin(angle), cos = Math.cos(angle);
                    const nx = cos * N.x + sin * B.x;
                    const ny = cos * N.y + sin * B.y;
                    const nz = cos * N.z + sin * B.z;
                    positions.push(pt.x + r * nx, pt.y + r * ny, pt.z + r * nz);
                    normals.push(nx, ny, nz);
                    uvs.push(j / radialSegs, t);
                }
            }
            for (let i = 0; i < segs; i++) {
                for (let j = 0; j < radialSegs; j++) {
                    const a = i * (radialSegs + 1) + j;
                    const b = a + radialSegs + 1;
                    indices.push(a, b, a + 1, b, b + 1, a + 1);
                }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
            geo.setIndex(indices);
            const mesh = new THREE.Mesh(geo, stemMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            return mesh;
        }

        /**
         * Build a curved leaf blade using subdivided plane
         * Width tapers from base to tip; curvature along length
         */
        function buildLeaf(length, maxWidth, curlY, curlZ, rotY, rotZ, color) {
            const segsLen = 18, segsW = 4;
            const positions = [];
            const normals = [];
            const uvs = [];
            const indices = [];

            for (let i = 0; i <= segsLen; i++) {
                const t = i / segsLen;
                const taper = Math.sin(t * Math.PI); // 0→1→0 but starts narrow → max → tip narrow
                const taper2 = 1 - t;               // taper from base
                const hw = maxWidth * 0.5 * Math.min(taper, taper2 * 2);
                const y = length * t + curlY * t * t;
                const z = curlZ * t * t;

                for (let j = 0; j <= segsW; j++) {
                    const s = j / segsW - 0.5;   // -0.5 → +0.5
                    const xOff = s * hw * 2;
                    const droopX = s * s * 0.06; // slight cross-curl
                    positions.push(xOff, y, z + droopX);
                    normals.push(0, 0.2, 1);
                    uvs.push(j / segsW, t);
                }
            }
            for (let i = 0; i < segsLen; i++) {
                for (let j = 0; j < segsW; j++) {
                    const a = i * (segsW + 1) + j;
                    const b = a + segsW + 1;
                    indices.push(a, b, a + 1, b, b + 1, a + 1);
                }
            }

            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
            geo.setIndex(indices);
            geo.computeVertexNormals();

            const mat = leafMatTop.clone();
            mat.color.setHex(color || 0x4db864);
            const front = new THREE.Mesh(geo, mat);
            const back = new THREE.Mesh(geo, leafMatBot);
            front.castShadow = true;
            back.castShadow = false;

            const group = new THREE.Group();
            group.add(front, back);
            group.rotation.y = rotY;
            group.rotation.z = rotZ;
            return group;
        }

        /**
         * Add a leaf at a given position on the culm pivot group
         */
        function addLeaf(parent, posY, rotY, length, width, curlY, curlZ, colorHex) {
            const leaf = buildLeaf(length, width, curlY, curlZ, 0, 0, colorHex);
            leaf.position.set(0, posY, 0);
            leaf.rotation.y = rotY;
            leaf.rotation.z = -Math.PI / 10;  // lean outward slightly
            parent.add(leaf);
        }

        /**
         * Build one panicle (rachis + spikelets)
         * rachisLen: length of main rachis, branchCount, etc.
         */
        function buildPanicle(rachisLen, branchCount) {
            const group = new THREE.Group();

            // Main rachis
            const rachisPts = [
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(0.05, rachisLen * 0.3, -0.05),
                new THREE.Vector3(0.1, rachisLen * 0.6, -0.12),
                new THREE.Vector3(0.18, rachisLen * 0.85, -0.22),
                new THREE.Vector3(0.28, rachisLen, -0.38)
            ];
            const rachisCurve = new THREE.CatmullRomCurve3(rachisPts);

            // Thin rachis tube
            const rachisGeo = new THREE.TubeGeometry(rachisCurve, 16, 0.018, 6, false);
            const rachisMesh = new THREE.Mesh(rachisGeo, panicleRachisMat);
            rachisMesh.castShadow = true;
            group.add(rachisMesh);

            // Primary branches + grains
            const branchPositions = [];
            for (let i = 0; i < branchCount; i++) {
                branchPositions.push((i + 0.5) / branchCount);
            }

            branchPositions.forEach((t, idx) => {
                const origin = rachisCurve.getPoint(t);
                const tangent = rachisCurve.getTangent(t);

                // branch direction: fan out from rachis
                const angle = (idx / branchCount) * Math.PI * 1.6 - 0.8;
                const branchLen = THREE.MathUtils.lerp(0.3, 0.15, t);
                const bDir = new THREE.Vector3(
                    Math.cos(angle) * 0.5,
                    -0.2,
                    Math.sin(angle) * 0.3 - 0.1
                ).normalize().multiplyScalar(branchLen);

                const branchEnd = origin.clone().add(bDir);
                const bCurve = new THREE.CatmullRomCurve3([origin, branchEnd]);
                const bGeo = new THREE.TubeGeometry(bCurve, 6, 0.01, 4, false);
                const bMesh = new THREE.Mesh(bGeo, panicleRachisMat);
                group.add(bMesh);

                // 2–3 grains at tip of each branch
                const grainCount = 2 + Math.floor(Math.random() * 2);
                for (let g = 0; g < grainCount; g++) {
                    const grainMat = g % 2 === 0 ? grainMatRipe : grainMatMilky;
                    const grainGeo = new THREE.SphereGeometry(0.045, 6, 5);
                    // scale it to be grain-shaped (elongated)
                    grainGeo.applyMatrix4(new THREE.Matrix4().makeScale(0.6, 1.5, 0.7));
                    const grain = new THREE.Mesh(grainGeo, grainMat);
                    const off = new THREE.Vector3(
                        (Math.random() - 0.5) * 0.08,
                        -g * 0.07 - 0.04,
                        (Math.random() - 0.5) * 0.05
                    );
                    grain.position.copy(branchEnd).add(off);
                    grain.rotation.set(
                        Math.random() * 0.3 - 0.15,
                        Math.random() * Math.PI * 2,
                        Math.random() * 0.2 - 0.1
                    );
                    grain.castShadow = true;
                    group.add(grain);
                }
            });

            return group;
        }

        /* ══════════════════════════════════
           BUILD CULMS
           ══════════════════════════════════ */
        const plantGroup = new THREE.Group();
        scene.add(plantGroup);

        // Wind animation state
        const windData = []; // { mesh, axis, amplitude, freq, phase, baseRot }

        /**
         * Create a single tiller (culm + leaves + optional panicle)
         */
        function buildTiller(opts) {
            const {
                offsetX = 0, offsetZ = 0,
                leanX = 0, leanZ = 0,
                height = 4.2,
                withPanicle = true,
                leafColor = 0x4db864,
                leafScale = 1.0,
                panicleLen = 0.9
            } = opts;

            const group = new THREE.Group();
            group.position.set(offsetX, 0.06, offsetZ);

            // CatmullRom control points — tall slender culm with natural lean
            const culmPts = [
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(leanX * 0.2, height * 0.25, leanZ * 0.2),
                new THREE.Vector3(leanX * 0.5, height * 0.55, leanZ * 0.4),
                new THREE.Vector3(leanX * 0.75, height * 0.78, leanZ * 0.6),
                new THREE.Vector3(leanX, height, leanZ)
            ];

            const culm = buildCulm(culmPts, 0.038, 0.012);
            group.add(culm);

            // Wind pivot for culm
            windData.push({
                obj: group,
                axis: 'z',
                amp: 0.018 + Math.random() * 0.01,
                freq: 0.9 + Math.random() * 0.3,
                phase: Math.random() * Math.PI * 2,
                base: 0
            });

            // Leaves at three node heights (low, mid, high)
            const nodeHeights = [height * 0.28, height * 0.52, height * 0.74];
            const leafAngles = [Math.PI * 0.15, Math.PI + 0.2, Math.PI * 0.6];
            const leafLengths = [1.8, 1.5, 1.2];
            const leafWidths = [0.11, 0.095, 0.08];
            const leafColors = [0x56c96e, 0x4db864, 0x3a9e52];

            nodeHeights.forEach((nh, ni) => {
                const curve = new THREE.CatmullRomCurve3(culmPts);
                // left leaf
                addLeaf(group, nh, leafAngles[ni], leafLengths[ni] * leafScale, leafWidths[ni], -0.4, 0.2, leafColors[ni]);
                // right leaf
                addLeaf(group, nh, leafAngles[ni] + Math.PI, leafLengths[ni] * leafScale, leafWidths[ni], -0.35, 0.18, leafColors[Math.min(ni + 1, 2)]);

                // Wind on each leaf
                group.children.slice(-2).forEach(leaf => {
                    windData.push({
                        obj: leaf,
                        axis: 'z',
                        amp: 0.04 + Math.random() * 0.03,
                        freq: 1.1 + Math.random() * 0.4,
                        phase: Math.random() * Math.PI * 2,
                        base: leaf.rotation.z
                    });
                });
            });

            // Flag leaf (topmost, tightest)
            addLeaf(group, height * 0.88, Math.PI * 0.05, 0.9 * leafScale, 0.065, -0.25, 0.12, 0x78d86e);
            addLeaf(group, height * 0.88, Math.PI * 1.05, 0.85 * leafScale, 0.06, -0.22, 0.1, 0x6dce62);

            // Panicle
            if (withPanicle) {
                const panicle = buildPanicle(panicleLen, 10 + Math.floor(Math.random() * 4));
                panicle.position.set(leanX, height, leanZ);
                windData.push({
                    obj: panicle,
                    axis: 'z',
                    amp: 0.03 + Math.random() * 0.02,
                    freq: 0.8 + Math.random() * 0.3,
                    phase: Math.random() * Math.PI * 2,
                    base: 0
                });
                group.add(panicle);
            }

            plantGroup.add(group);
            return group;
        }

        /* ── TILLER CONFIGURATION ── */
        buildTiller({ offsetX: 0, offsetZ: 0, leanX: 0.05, leanZ: 0, height: 4.2, withPanicle: true, leafScale: 1.0, panicleLen: 0.95 });
        buildTiller({ offsetX: -0.28, offsetZ: 0.06, leanX: -0.12, leanZ: 0.04, height: 3.85, withPanicle: true, leafScale: 0.92, panicleLen: 0.82 });
        buildTiller({ offsetX: 0.28, offsetZ: 0.04, leanX: 0.14, leanZ: -0.02, height: 3.9, withPanicle: true, leafScale: 0.92, panicleLen: 0.85 });
        buildTiller({ offsetX: -0.55, offsetZ: 0.12, leanX: -0.28, leanZ: 0.08, height: 3.5, withPanicle: true, leafScale: 0.82, panicleLen: 0.72 });
        buildTiller({ offsetX: 0.55, offsetZ: 0.1, leanX: 0.30, leanZ: -0.06, height: 3.55, withPanicle: true, leafScale: 0.82, panicleLen: 0.74 });
        buildTiller({ offsetX: -0.18, offsetZ: -0.25, leanX: -0.06, leanZ: -0.12, height: 3.65, withPanicle: false, leafScale: 0.85, panicleLen: 0 });
        buildTiller({ offsetX: 0.18, offsetZ: -0.22, leanX: 0.08, leanZ: -0.10, height: 3.7, withPanicle: false, leafScale: 0.88, panicleLen: 0 });

        /* ── SOFT GROUND SHADOW DISK ── */
        const shadowGeo = new THREE.CircleGeometry(1.05, 32);
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x2a5c2a,
            transparent: true,
            opacity: 0.12,
            depthWrite: false
        });
        const shadowDisk = new THREE.Mesh(shadowGeo, shadowMat);
        shadowDisk.rotation.x = -Math.PI / 2;
        shadowDisk.position.y = 0.061;
        scene.add(shadowDisk);

        /* ── ANIMATION LOOP ── */
        let animId = null;
        const clock = new THREE.Clock();

        // Global wind oscillator (parent group)
        const globalWind = { phase: 0 };

        function animate() {
            animId = requestAnimationFrame(animate);
            const t = clock.getElapsedTime();

            // Gentle global sway of entire plant
            plantGroup.rotation.z = Math.sin(t * 0.55) * 0.025;
            plantGroup.rotation.x = Math.sin(t * 0.38 + 1.2) * 0.012;

            // Per-object wind
            windData.forEach(wd => {
                const angle = wd.base + Math.sin(t * wd.freq + wd.phase) * wd.amp;
                wd.obj.rotation[wd.axis] = angle;
            });

            renderer.render(scene, camera);
        }
        animate();

        /* ── RESIZE OBSERVER ── */
        const ro = new ResizeObserver(() => {
            W = container.clientWidth;
            H = container.clientHeight;
            if (W < 10 || H < 10) return;
            camera.aspect = W / H;
            camera.updateProjectionMatrix();
            renderer.setSize(W, H);
        });
        ro.observe(container);

        /* ── CLEANUP ── */
        window._terravo3DCleanup = () => {
            cancelAnimationFrame(animId);
            ro.disconnect();
            renderer.dispose();
            canvas.remove();
        };
    }

    bootstrap();
})();
