import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Classmate", short_name: "Classmate", start_url: "/", display: "standalone", background_color: "#F8F8FC", theme_color: "#4B19C8",
    icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })) };
}
