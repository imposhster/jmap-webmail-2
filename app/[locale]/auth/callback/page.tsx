"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/stores/auth-store";
import { Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useParams } from "next/navigation";

function OAuthCallbackInner() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const t = useTranslations("login");
  const { loginWithOAuth } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const errorParam = searchParams.get("error");

    // When the login page is embedded in an iframe (the Nextcloud wrapper app),
    // the flow runs in a separate browsing context: a popup (interactive) or a
    // hidden iframe (silent, prompt=none). Both stash PKCE values in
    // localStorage so this context can read them, and on completion we hand off
    // to the originating window via postMessage instead of navigating.
    const flow = localStorage.getItem("oauth_flow"); // "popup" | "silent" | null
    // Only treat this as a handoff if the matching context is actually present,
    // so a stale flow marker can't hijack a normal top-level callback.
    const handoffMode =
      (flow === "popup" && !!window.opener) ||
      (flow === "silent" && window.parent !== window.self);
    const store = handoffMode ? localStorage : sessionStorage;

    const clearStored = () => {
      store.removeItem("oauth_state");
      store.removeItem("oauth_code_verifier");
      store.removeItem("oauth_server_url");
      localStorage.removeItem("oauth_flow");
    };

    const finishHandoff = (success: boolean, serverUrl?: string) => {
      // Popups notify their opener; the silent hidden iframe notifies its parent.
      const target = flow === "silent" ? window.parent : window.opener;
      try {
        target?.postMessage(
          { type: "jmapwebmail-oauth", success, serverUrl, flow },
          window.location.origin
        );
      } catch { /* target gone */ }
      clearStored();
      if (flow === "popup") window.close();
    };

    if (errorParam) {
      if (handoffMode) return finishHandoff(false);
      setError(errorParam === "access_denied" ? "access_denied" : "token_exchange_failed");
      return;
    }

    if (!code) {
      if (handoffMode) return finishHandoff(false);
      setError("missing_params");
      return;
    }

    const savedState = store.getItem("oauth_state");
    if (!state || state !== savedState) {
      if (handoffMode) return finishHandoff(false);
      setError("invalid_state");
      return;
    }

    const codeVerifier = store.getItem("oauth_code_verifier");
    const serverUrl = store.getItem("oauth_server_url");

    if (!codeVerifier || !serverUrl) {
      if (handoffMode) return finishHandoff(false);
      setError("missing_params");
      return;
    }

    const redirectUri = `${window.location.origin}/${params.locale}/auth/callback`;

    if (handoffMode) {
      // Exchange the code so the server sets the httpOnly refresh cookie, then
      // hand off to the originating window which finalizes from that cookie.
      fetch("/api/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, code_verifier: codeVerifier, redirect_uri: redirectUri }),
      })
        .then((res) => finishHandoff(res.ok, serverUrl))
        .catch(() => finishHandoff(false));
      return;
    }

    loginWithOAuth(serverUrl, code, codeVerifier, redirectUri)
      .then((success) => {
        if (success) {
          clearStored();
          router.push(`/${params.locale}`);
        } else {
          setError("token_exchange_failed");
        }
      })
      .catch(() => {
        setError("token_exchange_failed");
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- OAuth callback must run exactly once on mount

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20">
        <div className="w-full max-w-sm mx-auto px-4 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-red-500/10 mb-6">
            <AlertCircle className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="text-xl font-medium text-foreground mb-2">
            {t("oauth_error.title")}
          </h1>
          <p className="text-muted-foreground text-sm mb-6">
            {t(`oauth_error.${error}`)}
          </p>
          <Button
            variant="outline"
            onClick={() => router.push(`/${params.locale}/login`)}
          >
            {t("oauth_error.back_to_login")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20">
      <div className="w-full max-w-sm mx-auto px-4 text-center" role="status">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
        <p className="text-muted-foreground text-sm">{t("oauth_completing")}</p>
      </div>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/20">
          <div className="w-full max-w-sm mx-auto px-4 text-center" role="status">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
          </div>
        </div>
      }
    >
      <OAuthCallbackInner />
    </Suspense>
  );
}
