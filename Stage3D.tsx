"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Look, WEAPON_MAP } from "@/game/data";
import { CharRig, TEAM_COL, buildCharacter, buildGun, lm } from "@/game/models";

export interface StageProps {
  mode: "lobby" | "char" | "weapon" | "victory" | "defeat"; charIdx: number; look: Look; team?: 0 | 1 | null; weaponId?: string; scope?: number; bp?: number;
  focus?: "center" | "left" | "right"; squad?: number[]; fps?: number; res?: number; className?: string;
}

export default function Stage3D(props: StageProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props); propsRef.current = props;
  const api = useRef<{ rebuild: () => void } | null>(null);
  const key = JSON.stringify([props.mode, props.charIdx, props.look, props.team, props.weaponId, props.scope, props.bp, props.squad]);

  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * Math.max(0.75, propsRef.current.res ?? 1));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x05070b, 7, 16);
    const cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 60); cam.position.set(0, 1.35, 5.2);
    scene.add(new THREE.HemisphereLight(0xaab4c8, 0x101216, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(2, 4, 4); scene.add(key);
    const rim1 = new THREE.PointLight(0x2f6bff, 16, 12); rim1.position.set(-3.2, 2.2, -2.2); scene.add(rim1);
    const rim2 = new THREE.PointLight(0xff2a3a, 16, 12); rim2.position.set(3.2, 2.2, -2.2); scene.add(rim2);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0x14171d, metalness: 0.5, roughness: 0.45 })); floor.position.y = -0.06; scene.add(floor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.025, 8, 64), new THREE.MeshBasicMaterial({ color: 0x2f6bff })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; scene.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: 0xff2a3a })); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.01; scene.add(ring2);
    // particles
    const N = 140; const pg = new THREE.BufferGeometry(); const pp = new Float32Array(N * 3); const pc = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pp.set([(Math.random() - 0.5) * 9, Math.random() * 5, (Math.random() - 0.5) * 6 - 1], i * 3); const c = new THREE.Color().setHSL(Math.random(), 0.8, 0.6); pc.set([c.r, c.g, c.b], i * 3); }
    pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pc, 3));
    const parts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.04, transparent: true, opacity: 0.7, depthWrite: false, vertexColors: false, color: 0x9ab4ff })); scene.add(parts);
    const holder = new THREE.Group(); scene.add(holder);
    let rigs: CharRig[] = []; let gun: THREE.Group | null = null; let rotY = 0; let drag = false; let lastX = 0; let vel = 0; let auto = true;

    const rebuild = () => {
      const p = propsRef.current; holder.clear(); rigs = []; gun = null;
      const bgCol = p.mode === "defeat" ? 0xff2a3a : p.mode === "victory" ? (p.team === 1 ? 0xff2a3a : 0x2f6bff) : 0x2f6bff;
      (ring.material as THREE.MeshBasicMaterial).color.setHex(bgCol);
      if (p.mode === "weapon" && p.weaponId) {
        const g = buildGun(WEAPON_MAP[p.weaponId], p.scope ?? 0); const s = 2.4 / Math.max(0.6, WEAPON_MAP[p.weaponId].len); g.scale.setScalar(Math.min(s, 3.4)); g.position.y = 1.2; const c = new THREE.Group(); c.add(g); g.rotation.y = Math.PI / 2; holder.add(c); gun = c;
        floor.visible = false; ring.visible = false; ring2.visible = false;
      } else if (p.mode === "victory" || p.mode === "defeat") {
        floor.visible = true; ring.visible = true; ring2.visible = true;
        const squad = p.squad ?? [p.charIdx, (p.charIdx + 1) % 6, (p.charIdx + 2) % 6, (p.charIdx + 3) % 6];
        squad.forEach((ci, i) => {
          const look: Look = { ...p.look, cOutfit: p.team === 1 ? 5 : 3, outfit: ["of1", "of0", "of3", "of2"][i % 4], headgear: ["hg1", "hg6", "hg2", "hg1"][i % 4], mask: ["mk0", "mk1", "mk0", "mk2"][i % 4] };
          if (i === 0) Object.assign(look, p.look, { cOutfit: p.team === 1 ? 5 : 3 });
          const r = buildCharacter({ charIdx: ci, look, team: p.team ?? 0, weapon: null, bp: 1 + (i % 3) }); r.group.position.set((i - 1.5) * 1.15, 0, i === 1 || i === 2 ? 0.3 : -0.1); r.group.rotation.y = (i - 1.5) * -0.12; holder.add(r.group); rigs.push(r);
        });
        floor.scale.set(1.5, 1, 1);
      } else {
        floor.visible = true; ring.visible = true; ring2.visible = true; floor.scale.set(1, 1, 1);
        const r = buildCharacter({ charIdx: p.charIdx, look: p.look, team: p.team ?? null, weapon: WEAPON_MAP[propsRef.current.weaponId ?? "vx7"], bp: p.bp ?? 1, scope: p.scope }); holder.add(r.group); rigs.push(r);
      }
    };
    rebuild(); api.current = { rebuild };

    const resize = () => { const w = cv.clientWidth || 640, h = cv.clientHeight || 360; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    resize(); const ro = new ResizeObserver(resize); ro.observe(cv);
    const pd = (e: PointerEvent) => { if (propsRef.current.mode !== "char" && propsRef.current.mode !== "weapon" && propsRef.current.mode !== "lobby") return; drag = true; lastX = e.clientX; auto = false; cv.setPointerCapture?.(e.pointerId); };
    const pm = (e: PointerEvent) => { if (!drag) return; const dx = e.clientX - lastX; lastX = e.clientX; rotY += dx * 0.012; vel = dx * 0.012; };
    const pu = () => { drag = false; setTimeout(() => { if (!drag) auto = true; }, 2500); };
    cv.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu);

    let raf = 0, last = performance.now(), lastDraw = 0; const t0 = last;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); const fps = propsRef.current.fps ?? 45; if (now - lastDraw < 1000 / fps - 3) return; lastDraw = now;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000; const p = propsRef.current;
      if (auto) rotY += dt * (p.mode === "char" ? 0.35 : p.mode === "weapon" ? 0.7 : 0); else if (!drag) { rotY += vel; vel *= 0.92; }
      const foc = p.focus ?? "center"; const tx = p.mode === "victory" || p.mode === "defeat" ? 0 : foc === "left" ? -1.25 : foc === "right" ? 1.25 : 0; holder.position.x += (tx - holder.position.x) * Math.min(1, dt * 4);
      if (p.mode === "lobby") { const sw = Math.sin(t * 0.3) * 0.35 - 0.25; holder.rotation.y += (sw - holder.rotation.y) * Math.min(1, dt * 3); } else if (p.mode === "char" || p.mode === "weapon") holder.rotation.y = rotY; else holder.rotation.y = Math.sin(t * 0.4) * 0.08;
      rigs.forEach((r, i) => {
        const pose = p.mode === "victory" ? "victory" : p.mode === "defeat" ? "defeat" : p.mode === "lobby" && t % 12 > 8.5 ? "salute" : "idle";
        r.update(t + i * 0.4, { speed: 0, pose, dead: 0, crouch: false, armed: pose === "idle" });
      });
      if (gun) gun.position.y = Math.sin(t * 1.4) * 0.05;
      rim1.intensity = 15 + Math.sin(t * 1.3) * 5; rim2.intensity = 15 + Math.cos(t * 1.1) * 5; ring.rotation.z = t * 0.2; ring2.rotation.z = -t * 0.3;
      const pa = pg.attributes.position as THREE.BufferAttribute; const fall = p.mode === "victory" ? -1.6 : p.mode === "defeat" ? -0.6 : 0.12;
      for (let i = 0; i < N; i++) { let y = pa.getY(i) + fall * dt; if (y < 0) y += 5; if (y > 5) y -= 5; pa.setY(i, y); pa.setX(i, pa.getX(i) + Math.sin(t + i) * dt * 0.1); }
      pa.needsUpdate = true; (parts.material as THREE.PointsMaterial).color.setHex(p.mode === "victory" ? 0xffd860 : p.mode === "defeat" ? 0xff6a6a : 0x9ab4ff);
      renderer.render(scene, cam);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu);
      scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Points).isPoints) { if (m.geometry && ![...[]].length) { /* shared geometries are cached globally; only dispose local */ } } });
      [floor, ring, ring2].forEach((m) => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }); pg.dispose(); (parts.material as THREE.Material).dispose();
      renderer.dispose(); renderer.forceContextLoss(); api.current = null; void lm; void TEAM_COL;
    };
  }, []);

  useEffect(() => { api.current?.rebuild(); }, [key]);
  return <canvas ref={ref} className={`w-full h-full block touch-none ${props.className ?? ""}`} />;
}
