"use client";

import { useEffect, useRef } from "react";

const vertexShaderSource = `
  attribute vec2 a_position;
  varying vec2 v_uv;

  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentShaderSource = `
  precision highp float;

  varying vec2 v_uv;
  uniform vec2 u_resolution;
  uniform vec2 u_pointer;
  uniform float u_time;
  uniform float u_hover;

  float gridLine(float value, float scale) {
    float cell = abs(fract(value * scale) - 0.5);
    return smoothstep(0.465, 0.5, cell);
  }

  void main() {
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 delta = v_uv - u_pointer;
    delta.x *= aspect;

    float distanceToPointer = length(delta);
    float field = exp(-distanceToPointer * distanceToPointer * 18.0) * u_hover;
    float ripple = sin(distanceToPointer * 42.0 - u_time * 3.2) * 0.5 + 0.5;
    vec2 direction = normalize(delta + vec2(0.0001));
    vec2 warpedUv = v_uv + direction * field * (0.014 + ripple * 0.026);

    float vertical = gridLine(warpedUv.x, 22.0);
    float horizontal = gridLine(warpedUv.y, 13.0);
    float grid = max(vertical, horizontal);
    float halo = exp(-distanceToPointer * distanceToPointer * 28.0) * u_hover;
    float pulse = 0.72 + 0.28 * sin(u_time * 1.15);

    vec3 silver = vec3(0.79, 0.81, 0.84);
    vec3 emberCore = vec3(1.0, 0.914, 0.659);
    vec3 flame = vec3(0.961, 0.545, 0.235);
    vec3 crimson = vec3(0.69, 0.18, 0.29);
    vec3 emberChar = vec3(0.145, 0.063, 0.118);

    float emberPosition = clamp(distanceToPointer / 0.42, 0.0, 1.0);
    vec3 ember = mix(emberCore, flame, smoothstep(0.0, 0.33, emberPosition));
    ember = mix(ember, crimson, smoothstep(0.33, 0.67, emberPosition));
    ember = mix(ember, emberChar, smoothstep(0.67, 1.0, emberPosition));

    vec3 lineColor = mix(silver, ember, clamp(field * 1.35, 0.0, 1.0));
    vec3 color =
      lineColor * grid * (0.04 + field * 0.36) +
      ember * halo * 0.16 * pulse;
    float alpha = grid * (0.045 + field * 0.34) + halo * 0.14;

    gl_FragColor = vec4(color, alpha);
  }
`;

function createShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
) {
  const shader = gl.createShader(type);

  if (!shader) return null;

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }

  return shader;
}

export function HeroWebGL() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;

    if (!canvas || !host) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });

    if (!gl) {
      canvas.dataset.webgl = "unavailable";
      return;
    }

    const vertexShader = createShader(
      gl,
      gl.VERTEX_SHADER,
      vertexShaderSource,
    );
    const fragmentShader = createShader(
      gl,
      gl.FRAGMENT_SHADER,
      fragmentShaderSource,
    );

    if (!vertexShader || !fragmentShader) {
      canvas.dataset.webgl = "unavailable";
      return;
    }

    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.webgl = "unavailable";
      gl.deleteProgram(program);
      return;
    }

    const positionBuffer = gl.createBuffer();
    const positionLocation = gl.getAttribLocation(program, "a_position");
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
    const pointerLocation = gl.getUniformLocation(program, "u_pointer");
    const timeLocation = gl.getUniformLocation(program, "u_time");
    const hoverLocation = gl.getUniformLocation(program, "u_hover");

    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    gl.useProgram(program);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const pointer = { x: 0.5, y: 0.48 };
    const pointerTarget = { x: 0.5, y: 0.48 };
    let hover = 0;
    let hoverTarget = 0;
    let frameId = 0;
    let isVisible = true;
    let isDocumentVisible = !document.hidden;
    let startTime = performance.now();

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(rect.width * pixelRatio));
      const height = Math.max(1, Math.round(rect.height * pixelRatio));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    const draw = (now: number) => {
      frameId = 0;

      const reduceMotion = prefersReducedMotion.matches;
      pointer.x += (pointerTarget.x - pointer.x) * (reduceMotion ? 1 : 0.09);
      pointer.y += (pointerTarget.y - pointer.y) * (reduceMotion ? 1 : 0.09);
      hover += (hoverTarget - hover) * (reduceMotion ? 1 : 0.08);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform2f(pointerLocation, pointer.x, pointer.y);
      gl.uniform1f(timeLocation, reduceMotion ? 0 : (now - startTime) / 1000);
      gl.uniform1f(hoverLocation, reduceMotion ? 0 : hover);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (isVisible && isDocumentVisible && !reduceMotion) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    const requestDraw = () => {
      if (!isVisible || !isDocumentVisible) return;
      if (!frameId) frameId = window.requestAnimationFrame(draw);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;

      const rect = host.getBoundingClientRect();
      pointerTarget.x = (event.clientX - rect.left) / rect.width;
      pointerTarget.y = 1 - (event.clientY - rect.top) / rect.height;
      hoverTarget = 1;
      requestDraw();
    };

    const handlePointerLeave = () => {
      hoverTarget = 0;
      requestDraw();
    };

    const handleMotionPreference = () => {
      hoverTarget = 0;
      requestDraw();
    };

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden;

      if (isDocumentVisible && isVisible) {
        startTime = performance.now();
        requestDraw();
      } else if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      requestDraw();
    });
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && isDocumentVisible) {
        startTime = performance.now();
        requestDraw();
      } else if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    });

    resize();
    resizeObserver.observe(host);
    visibilityObserver.observe(host);
    host.addEventListener("pointermove", handlePointerMove);
    host.addEventListener("pointerleave", handlePointerLeave);
    prefersReducedMotion.addEventListener("change", handleMotionPreference);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    requestDraw();

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerleave", handlePointerLeave);
      prefersReducedMotion.removeEventListener("change", handleMotionPreference);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-webgl" aria-hidden="true" />;
}
