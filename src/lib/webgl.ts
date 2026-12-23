/** False on machines where 3D would fail or crawl; those get still images instead. */
export const canRender3D = (() => {
  let answer: boolean | undefined;
  return () => {
    if (answer === undefined) {
      try {
        const gl = document.createElement("canvas").getContext("webgl2");
        answer = !!gl;
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      } catch {
        answer = false;
      }
    }
    return answer;
  };
})();
