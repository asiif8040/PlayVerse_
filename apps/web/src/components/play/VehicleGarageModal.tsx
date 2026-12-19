"use client";

import * as React from "react";
import * as THREE from "three";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VEHICLE_CATALOG, getVehicleById } from "@/engine3d/vehicles";
import { buildRealisticVehicle } from "@/engine3d/models";
import { useProgressionStore } from "@/stores/useProgressionStore";

const PAINTS = [
  "#F59E0B",
  "#EF4444",
  "#3B82F6",
  "#171717",
  "#10B981",
  "#06B6D4",
  "#F8FAFC",
  "#64748B",
];

export function VehicleGarageModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { garage, updateGarage } = useProgressionStore();
  const mountRef = React.useRef<HTMLDivElement>(null);
  const spec = getVehicleById(garage.selectedCarId);

  React.useEffect(() => {
    if (!open) return;
    const container = mountRef.current;
    if (!container) return;

    const w = container.clientWidth || 480;
    const h = 230;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f7f5);

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 50);
    camera.position.set(4.5, 2.2, 5.0);
    camera.lookAt(0, 0.5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.0));
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(5, 8, 5);
    scene.add(key);

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.4, 0.14, 36),
      new THREE.MeshStandardMaterial({ color: 0xe7e5e4, metalness: 0.1, roughness: 0.6 })
    );
    pad.position.y = -0.07;
    scene.add(pad);

    const { group } = buildRealisticVehicle({
      spec,
      paintColor: garage.paintColor,
      spoilerStyle: garage.spoilerStyle,
      wheelStyle: garage.wheelStyle,
    });
    scene.add(group);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      group.rotation.y += 0.008;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, [open, spec, garage.paintColor, garage.spoilerStyle, garage.wheelStyle]);

  return (
    <Modal open={open} onClose={onClose} title="Vehicle Garage" className="max-w-2xl">
      <div className="space-y-4">
        <div
          ref={mountRef}
          className="w-full h-[230px] rounded-xl overflow-hidden border border-[#E7E5E4]"
        />

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {VEHICLE_CATALOG.map((car) => (
            <button
              key={car.id}
              onClick={() =>
                updateGarage({ selectedCarId: car.id, paintColor: car.defaultColor })
              }
              className={`rounded-xl border p-2 text-left cursor-pointer transition-colors ${
                garage.selectedCarId === car.id
                  ? "border-[#171717] bg-[#F7F7F5]"
                  : "border-[#E7E5E4] bg-white hover:bg-[#FAFAF9]"
              }`}
            >
              <p className="text-[11px] font-semibold text-[#171717] truncate">{car.name}</p>
              <p className="text-[10px] text-[#737373] truncate">{car.category}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <Stat label="Top Speed" val={`${spec.topSpeedKmh} km/h`} />
          <Stat label="Acceleration" val={`${spec.acceleration}/100`} />
          <Stat label="Handling" val={`${spec.handling}/100`} />
          <Stat label="Braking" val={`${spec.braking}/100`} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5">
            {PAINTS.map((c) => (
              <button
                key={c}
                onClick={() => updateGarage({ paintColor: c })}
                aria-label={`Paint ${c}`}
                className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                  garage.paintColor === c ? "border-[#171717] scale-110" : "border-[#E7E5E4]"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="flex gap-1.5">
            {(["none", "sport", "gt"] as const).map((sp) => (
              <Badge
                key={sp}
                variant={garage.spoilerStyle === sp ? "primary" : "default"}
                className="cursor-pointer capitalize"
                onClick={() => updateGarage({ spoilerStyle: sp })}
              >
                Wing: {sp}
              </Badge>
            ))}
          </div>

          <div className="flex gap-1.5">
            {(["alloy", "carbon", "gold"] as const).map((wh) => (
              <Badge
                key={wh}
                variant={garage.wheelStyle === wh ? "primary" : "default"}
                className="cursor-pointer capitalize"
                onClick={() => updateGarage({ wheelStyle: wh })}
              >
                {wh}
              </Badge>
            ))}
          </div>
        </div>

        <Button variant="primary" className="w-full" onClick={onClose}>
          Confirm Vehicle
        </Button>
      </div>
    </Modal>
  );
}

function Stat({ label, val }: { label: string; val: string }) {
  return (
    <div className="rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] py-2 px-2">
      <p className="text-xs font-semibold text-[#171717]">{val}</p>
      <p className="text-[10px] text-[#737373]">{label}</p>
    </div>
  );
}
