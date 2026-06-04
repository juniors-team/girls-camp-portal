import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Next 16's proxy layer caps request bodies at 10MB by default. Day 2
    // uploads 3D model files (.glb/.obj/.stl/.fbx) which can run large after
    // Meshy bakes textures, so bump both this AND the server-action
    // bodySizeLimit below to 128MB.
    proxyClientMaxBodySize: "128mb",
    serverActions: {
      bodySizeLimit: "128mb",
    },
  },
};

export default nextConfig;
