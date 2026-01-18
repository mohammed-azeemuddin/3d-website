import "./style.css";

const prefersReducedMotion =
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type PointerState = { x: number; y: number; active: boolean };
const form = document.querySelector<HTMLFormElement>(".cta__form");
if (form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    form.classList.add("cta__form--sent");
    window.setTimeout(() => form.classList.remove("cta__form--sent"), 1600);
  });
}

const start = () => {
  window.requestAnimationFrame(() => {
    void init3D();
    void initRevealMotion();
  });
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start, { once: true });
} else {
  start();
}

async function initRevealMotion() {
  if (prefersReducedMotion) return;

  const [{ default: gsap }, { default: ScrollTrigger }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger")
  ]);

  gsap.registerPlugin(ScrollTrigger);

  const revealEls = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
  revealEls.forEach((el) => {
    gsap.fromTo(
      el,
      { y: 18, opacity: 0, filter: "blur(6px)" },
      {
        y: 0,
        opacity: 1,
        filter: "blur(0px)",
        duration: 0.9,
        ease: "power2.out",
        scrollTrigger: {
          trigger: el,
          start: "top 86%",
          toggleActions: "play none none reverse"
        }
      }
    );
  });
}

async function init3D() {
  const canvas = document.getElementById("webgl") as HTMLCanvasElement | null;
  if (!canvas) return;

  const THREE = await import("three");

  const pointer: PointerState = { x: 0, y: 0, active: false };

  const finePointer = window.matchMedia?.("(pointer: fine)").matches ?? false;
  if (finePointer && !prefersReducedMotion) {
    window.addEventListener(
      "pointermove",
      (e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        pointer.x = nx;
        pointer.y = ny;
        pointer.active = true;
      },
      { passive: true }
    );
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearAlpha(0);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.2, 6.2);
  scene.add(camera);

  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff2dc, 1.1);
  keyLight.position.set(4, 5, 6);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd7f2d6, 0.55);
  fillLight.position.set(-6, 2, 4);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(0xf6d88f, 0.7, 30);
  rimLight.position.set(-2, 1.2, -6);
  scene.add(rimLight);

  const productGroup = new THREE.Group();
  scene.add(productGroup);

  const createLabelTexture = () => {
    const cnv = document.createElement("canvas");
    cnv.width = 1536;
    cnv.height = 768;
    const ctx = cnv.getContext("2d");
    if (!ctx) throw new Error("Missing 2D context");

    const grad = ctx.createLinearGradient(0, 0, cnv.width, cnv.height);
    grad.addColorStop(0, "#1e5a3b");
    grad.addColorStop(0.35, "#e7e1b0");
    grad.addColorStop(0.7, "#c89d6d");
    grad.addColorStop(1, "#223024");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cnv.width, cnv.height);

    const soft = ctx.createRadialGradient(
      cnv.width * 0.42,
      cnv.height * 0.45,
      40,
      cnv.width * 0.48,
      cnv.height * 0.5,
      cnv.width * 0.55
    );
    soft.addColorStop(0, "rgba(255, 255, 255, 0.16)");
    soft.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, cnv.width, cnv.height);

    const vignette = ctx.createLinearGradient(0, 0, cnv.width, 0);
    vignette.addColorStop(0, "rgba(0,0,0,0.24)");
    vignette.addColorStop(0.12, "rgba(0,0,0,0)");
    vignette.addColorStop(0.88, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,0.24)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, cnv.width, cnv.height);

    ctx.save();
    ctx.translate(0, cnv.height * 0.52);

    ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
    ctx.font = "600 68px ui-sans-serif, system-ui, -apple-system, Segoe UI, Inter";
    ctx.fillText("MONK FRUIT", 120, -120);

    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = "500 40px ui-sans-serif, system-ui, -apple-system, Segoe UI, Inter";
    ctx.fillText("seasonal tonic", 120, -64);

    ctx.fillStyle = "rgba(10, 18, 12, 0.56)";
    ctx.font = "500 26px ui-sans-serif, system-ui, -apple-system, Segoe UI, Inter";
    ctx.fillText("greens • soft yellows • warm earth", 120, -20);

    ctx.restore();

    const tex = new THREE.CanvasTexture(cnv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(1, 1);
    tex.needsUpdate = true;
    return tex;
  };

  const labelTexture = createLabelTexture();
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  labelTexture.anisotropy = clamp(renderer.capabilities.getMaxAnisotropy(), 1, 8);

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf3f1e7,
    roughness: 0.55,
    metalness: 0.05,
    clearcoat: 0.35,
    clearcoatRoughness: 0.7,
    map: labelTexture
  });

  const capMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x1f3c2d,
    roughness: 0.7,
    metalness: 0.08,
    clearcoat: 0.25,
    clearcoatRoughness: 0.8
  });

  const radius = 1.15;
  const height = 3.15;

  const bodyGeometry = new THREE.CylinderGeometry(radius, radius, height, 128, 1, true);
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.rotation.y = Math.PI * 0.2;
  productGroup.add(body);

  const capGeometry = new THREE.CylinderGeometry(radius * 1.01, radius * 1.01, 0.18, 96);
  const topCap = new THREE.Mesh(capGeometry, capMaterial);
  topCap.position.y = height / 2 + 0.09;
  productGroup.add(topCap);

  const bottomCap = new THREE.Mesh(capGeometry, capMaterial);
  bottomCap.position.y = -height / 2 - 0.09;
  productGroup.add(bottomCap);

  const undersideGeometry = new THREE.CircleGeometry(radius * 1.01, 96);
  const undersideMat = new THREE.MeshStandardMaterial({
    color: 0x12251c,
    roughness: 0.95,
    metalness: 0.02
  });
  const bottomDisk = new THREE.Mesh(undersideGeometry, undersideMat);
  bottomDisk.rotation.x = -Math.PI / 2;
  bottomDisk.position.y = -height / 2 - 0.18;
  productGroup.add(bottomDisk);

  productGroup.position.set(1.55, -0.15, 0);

  let scrollTarget = 0;
  let scrollSmoothed = 0;

  const updateScrollTarget = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollTarget = clamp(window.scrollY / max, 0, 1);
  };
  updateScrollTarget();
  window.addEventListener("scroll", updateScrollTarget, { passive: true });

  let width = 0;
  let heightPx = 0;
  const resize = () => {
    width = window.innerWidth;
    heightPx = window.innerHeight;
    camera.aspect = width / heightPx;
    camera.updateProjectionMatrix();
    renderer.setSize(width, heightPx, false);
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });

  let raf = 0;
  let last = performance.now();

  const tick = (now: number) => {
    raf = window.requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    scrollSmoothed = prefersReducedMotion
      ? scrollTarget
      : lerp(scrollSmoothed, scrollTarget, 1 - Math.pow(0.001, dt));

    const baseRot = scrollSmoothed * Math.PI * 2.2;
    const mouseRotX = pointer.active ? pointer.y * 0.14 : 0;
    const mouseRotY = pointer.active ? pointer.x * 0.18 : 0;

    productGroup.rotation.x = lerp(
      productGroup.rotation.x,
      mouseRotX,
      prefersReducedMotion ? 1 : 0.08
    );
    productGroup.rotation.y = lerp(
      productGroup.rotation.y,
      baseRot + mouseRotY,
      prefersReducedMotion ? 1 : 0.06
    );

    const yLift = Math.sin(scrollSmoothed * Math.PI) * 0.16;
    productGroup.position.y = lerp(
      productGroup.position.y,
      -0.15 + yLift,
      prefersReducedMotion ? 1 : 0.05
    );

    const z = 6.2 - scrollSmoothed * 0.7;
    camera.position.z = lerp(camera.position.z, z, prefersReducedMotion ? 1 : 0.05);

    const tilt = -0.06 + scrollSmoothed * 0.08;
    camera.rotation.x = lerp(camera.rotation.x, tilt, prefersReducedMotion ? 1 : 0.05);

    keyLight.intensity = lerp(
      keyLight.intensity,
      1.05 + Math.sin(now * 0.0006) * 0.05,
      prefersReducedMotion ? 1 : 0.03
    );

    renderer.render(scene, camera);
  };

  const startLoop = () => {
    if (raf) return;
    last = performance.now();
    raf = window.requestAnimationFrame(tick);
  };

  const stopLoop = () => {
    if (!raf) return;
    window.cancelAnimationFrame(raf);
    raf = 0;
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  startLoop();
}
