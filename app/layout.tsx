import "./globals.css";
import "@fontsource-variable/plus-jakarta-sans";
import { Nav } from "./ui";
export const metadata = { title: "Classmate: Learn. Connect. Grow." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <Nav />
    <main>{children}</main>
  </body></html>;
}
