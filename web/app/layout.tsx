import "./globals.css";
import Shell from "./shell";

export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body><Shell>{children}</Shell></body></html>;
}
