import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    domains: [
      'ik.imagekit.io',
      'ui-avatars.com',
      'res.cloudinary.com',
      'cloudinary.com',
    ],
  },
};

export default nextConfig;
