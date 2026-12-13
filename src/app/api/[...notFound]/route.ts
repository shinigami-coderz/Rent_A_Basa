import { NextResponse } from "next/server";

function handleNotFound() {
  return NextResponse.json(
    {
      success: false,
      message: "API endpoint not found",
      error: "API endpoint not found",
      code: "NOT_FOUND",
    },
    { status: 404 }
  );
}

export const GET = handleNotFound;
export const POST = handleNotFound;
export const PUT = handleNotFound;
export const PATCH = handleNotFound;
export const DELETE = handleNotFound;
export const OPTIONS = handleNotFound;
