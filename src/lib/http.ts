export function jsonError(error: unknown) {
  const status =
    typeof error === "object" && error && "status" in error
      ? Number((error as { status: number }).status) || 500
      : 500;
  const message = error instanceof Error ? error.message : "Something went wrong";
  return Response.json({ error: message }, { status });
}

export function readToken(request: Request, header: string) {
  return request.headers.get(header);
}
