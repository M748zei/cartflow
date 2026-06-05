import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join } from "path";
import { getSessionUser } from "@/lib/auth/session";
import { isLocalMode } from "@/lib/config";

const UPLOADS_DIR = join(process.cwd(), ".data", "uploads");

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

type RouteContext = { params: { userId: string; filename: string } };

export async function GET(_request: NextRequest, context: RouteContext) {
  if (!isLocalMode()) {
    return NextResponse.json({ error: "Non disponible" }, { status: 404 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { userId, filename } = context.params;
  if (user.id !== userId) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  if (!/^[\w-]+\.(jpg|jpeg|png|webp|gif)$/i.test(filename)) {
    return NextResponse.json({ error: "Fichier invalide" }, { status: 400 });
  }

  try {
    const path = join(UPLOADS_DIR, userId, filename);
    const buf = await readFile(path);
    const ext = filename.slice(filename.lastIndexOf(".")).toLowerCase();
    return new NextResponse(buf, {
      headers: {
        "Content-Type": MIME[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }
}
