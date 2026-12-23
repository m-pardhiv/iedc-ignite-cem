import { useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { IGNO_MODEL, IgnoLoader } from "./ignoModel";
import { IgnoRig } from "./ignoRig";

export function useIgno() {
  const model = useLoader(IgnoLoader, IGNO_MODEL);
  return useMemo(() => new IgnoRig(model), [model]);
}
useLoader.preload(IgnoLoader, IGNO_MODEL);
