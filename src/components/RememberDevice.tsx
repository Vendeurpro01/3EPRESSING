"use client";
import { useEffect } from "react";
import { rememberDeviceFromTracking } from "@/app/actions";

export function RememberDevice({ token }: { token: string }) {
  useEffect(() => { rememberDeviceFromTracking(token).catch(() => {}); }, [token]);
  return null;
}
