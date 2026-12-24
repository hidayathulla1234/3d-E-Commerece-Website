import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { ModelVariantOption } from '@/data/models';

interface VariantMapping {
  material: number;
  variants: number[];
}

interface GLTFExtensionData {
  KHR_materials_variants?: {
    mappings?: VariantMapping[];
  };
}

interface GLTFParserLike {
  json?: {
    extensions?: {
      KHR_materials_variants?: {
        variants?: { name: string }[];
      };
    };
  };
  getDependency: (type: 'material', index: number) => Promise<THREE.Material>;
}

interface ModelAssetProps {
  url: string;
  targetSize: number;
  activeVariant?: ModelVariantOption;
}

/**
 * Loads a self-hosted compressed .glb asset, normalizes its scale and bottom
 * center onto y = 0, and switches native `KHR_materials_variants` (or falls
 * back to subtle base-material tinting when a model has no variant extension).
 */
export function ModelAsset({ url, targetSize, activeVariant }: ModelAssetProps) {
  const gltf = useGLTF(url);

  const { sceneClone, scale, offset, meshOriginals } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const originals = new Map<
      THREE.Mesh,
      { material: THREE.Material | THREE.Material[]; baseColor?: THREE.Color }
    >();

    clone.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        if (Array.isArray(node.material)) {
          const clonedMats = node.material.map((m) => m.clone());
          node.material = clonedMats;
          originals.set(node, { material: clonedMats });
        } else if (node.material) {
          const clonedMat = node.material.clone();
          node.material = clonedMat;
          const baseColor =
            clonedMat instanceof THREE.MeshStandardMaterial
              ? clonedMat.color.clone()
              : undefined;
          originals.set(node, { material: clonedMat, baseColor });
        }
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const normalizedScale = targetSize / maxDim;

    return {
      sceneClone: clone,
      scale: normalizedScale,
      offset: new THREE.Vector3(-center.x, -box.min.y, -center.z),
      meshOriginals: originals,
    };
  }, [gltf.scene, targetSize]);

  useEffect(() => {
    let cancelled = false;
    const parser = gltf.parser as unknown as GLTFParserLike | undefined;

    async function applyVariant() {
      const variantDefs = parser?.json?.extensions?.KHR_materials_variants?.variants;
      const wantedName = activeVariant?.materialVariantName;

      if (variantDefs && wantedName && parser) {
        const variantIdx = variantDefs.findIndex(
          (v) => v.name.toLowerCase() === wantedName.toLowerCase(),
        );

        if (variantIdx >= 0) {
          for (const [mesh, original] of meshOriginals.entries()) {
            const ext = mesh.userData?.gltfExtensions as GLTFExtensionData | undefined;
            const mappings = ext?.KHR_materials_variants?.mappings;
            if (!mappings) continue;

            const match = mappings.find((m) => m.variants.includes(variantIdx));
            if (match) {
              const resolved = await parser.getDependency('material', match.material);
              if (cancelled) return;
              mesh.material = resolved;
            } else {
              mesh.material = original.material;
            }
          }
          return;
        }
      }

      // Fallback tinting strictly for models without KHR_materials_variants
      // (preserves glass/transmission/iridescence materials untouched).
      const tint = activeVariant?.tintHex ? new THREE.Color(activeVariant.tintHex) : null;

      for (const [mesh, original] of meshOriginals.entries()) {
        mesh.material = original.material;
        if (original.material instanceof THREE.MeshStandardMaterial && original.baseColor) {
          const matName = original.material.name || '';
          const isGlassOrIridescent = /transmission|glass|iridesc/i.test(matName);
          if (isGlassOrIridescent) continue;

          if (tint) {
            original.material.color.copy(original.baseColor).lerp(tint, 0.72);
          } else {
            original.material.color.copy(original.baseColor);
          }
          original.material.needsUpdate = true;
        }
      }
    }

    void applyVariant();
    return () => {
      cancelled = true;
    };
  }, [activeVariant, gltf.parser, meshOriginals]);

  return (
    <group scale={scale}>
      <primitive object={sceneClone} position={offset} />
    </group>
  );
}
