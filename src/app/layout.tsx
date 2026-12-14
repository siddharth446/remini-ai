import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "PicShine AI - Advanced Photo Enhancement",
  description:
    "Transform your photos with PicShine AI, the ultimate AI photo enhancer. Instantly upscale, colorize, remove scratches, and restore your images to stunning quality.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (!process.env.GOOGLE_API_KEY || !process.env.PICSHINE_IMAGE_MODEL)
    redirect("/studio/index.html");
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <div style={{ textAlign: "center", padding: 12 }}>
          Cloud mode sends selected images to Google for processing.{" "}
          <a style={{ textDecoration: "underline" }} href="/studio/index.html">
            Use on-device editor
          </a>
        </div>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
