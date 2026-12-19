"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { dispatchProfileFocusTargetReady } from "@/lib/profile-focus-ready";
import { Button } from "@/components/ui/Button";
import {
  PARTNER_LOGO_ACCEPT,
  uploadPartnerLogoImage,
} from "@/lib/partner-logo-upload";
import styles from "./WorkingProfilePartnerPublicStep.module.css";

type Props = {
  logoUrl: string;
  disabled?: boolean;
  onChange: (url: string) => void;
};

export function PartnerLogoBlock({ logoUrl, disabled = false, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const url = logoUrl.trim();
  const locked = disabled || uploading;

  useEffect(() => {
    dispatchProfileFocusTargetReady("logo");
  }, []);

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);
    void uploadPartnerLogoImage(file).then((result) => {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
      if (result.ok) {
        onChange(result.url);
        setUploadError("");
      } else {
        setUploadError(result.error);
      }
    });
  };

  return (
    <div className={styles.logoBlock} data-testid="wpp-logo" data-profile-focus="logo">
      <strong>Логотип</strong>
      <p>Показывается в карточке и на листе КП вместо двух букв.</p>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.logoThumb} src={url} alt="Логотип" data-testid="wpp-logo-thumb" />
      ) : null}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={PARTNER_LOGO_ACCEPT}
        className={styles.srOnly}
        disabled={locked}
        onChange={onFileChange}
      />
      <Button
        type="button"
        variant="secondary"
        className={styles.mediaActionBtn}
        disabled={locked}
        data-testid="wpp-logo-add"
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? "Загрузка…" : url ? "Заменить логотип" : "Загрузить логотип"}
      </Button>
      {url ? (
        <Button
          type="button"
          variant="text"
          className={styles.mediaActionBtn}
          disabled={locked}
          data-testid="wpp-logo-remove"
          onClick={() => {
            setUploadError("");
            onChange("");
          }}
        >
          Убрать логотип
        </Button>
      ) : null}
      {uploadError ? (
        <p className={styles.inlineError} role="alert">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}