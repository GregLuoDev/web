"use client";

import { useRef, useState } from "react";
import { Alert, Box, TextField, Typography } from "@mui/material";
import ImageRoundedIcon from "@mui/icons-material/ImageRounded";

interface ClipboardFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: string;
  minRows?: number;
}

interface ImagePart {
  type: "text" | "image";
  value: string;
  alt?: string;
}

function partsForValue(value: string): ImagePart[] {
  const pattern = /!\[([^\]]*)\]\((data:image\/[^)]+)\)/g;
  const parts: ImagePart[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(value)) !== null) {
    if (match.index > cursor)
      parts.push({ type: "text", value: value.slice(cursor, match.index) });
    parts.push({ type: "image", value: match[2], alt: match[1] });
    cursor = pattern.lastIndex;
  }
  if (cursor < value.length)
    parts.push({ type: "text", value: value.slice(cursor) });
  if (parts.length === 0 && value) parts.push({ type: "text", value });
  return parts;
}

function textForValue(value: string): string {
  return partsForValue(value)
    .filter((part) => part.type === "text")
    .map((part) => part.value)
    .join("");
}

function imageMarkup(part: ImagePart): string {
  return `![${part.alt ?? ""}](${part.value})`;
}

function updateTextValue(value: string, nextText: string): string {
  const parts = partsForValue(value);
  const currentText = parts
    .filter((part) => part.type === "text")
    .map((part) => part.value)
    .join("");
  let prefix = 0;
  while (
    prefix < currentText.length &&
    prefix < nextText.length &&
    currentText[prefix] === nextText[prefix]
  ) {
    prefix += 1;
  }
  let suffix = 0;
  while (
    suffix < currentText.length - prefix &&
    suffix < nextText.length - prefix &&
    currentText[currentText.length - suffix - 1] ===
      nextText[nextText.length - suffix - 1]
  ) {
    suffix += 1;
  }

  const currentEnd = currentText.length - suffix;
  const replacement = nextText.slice(prefix, nextText.length - suffix);
  let textOffset = 0;
  let inserted = false;
  let result = "";

  for (const part of parts) {
    if (part.type === "image") {
      result += imageMarkup(part);
      continue;
    }

    const partEnd = textOffset + part.value.length;
    const keepStart = Math.max(
      0,
      Math.min(part.value.length, prefix - textOffset),
    );
    const keepEnd = Math.max(
      keepStart,
      Math.min(part.value.length, currentEnd - textOffset),
    );
    result += part.value.slice(0, keepStart);
    if (!inserted && prefix <= partEnd) {
      result += replacement;
      inserted = true;
    }
    result += part.value.slice(keepEnd);
    textOffset = partEnd;
  }

  return inserted ? result : result + replacement;
}

function insertImageAtTextOffset(
  value: string,
  textOffset: number,
  image: string,
): string {
  const parts = partsForValue(value);
  let currentOffset = 0;
  let inserted = false;
  let result = "";

  for (const part of parts) {
    if (part.type === "image") {
      result += imageMarkup(part);
      continue;
    }

    const partEnd = currentOffset + part.value.length;
    if (!inserted && textOffset <= partEnd) {
      const localOffset = Math.max(
        0,
        Math.min(part.value.length, textOffset - currentOffset),
      );
      result +=
        part.value.slice(0, localOffset) +
        image +
        part.value.slice(localOffset);
      inserted = true;
    } else {
      result += part.value;
    }
    currentOffset = partEnd;
  }

  return inserted ? result : result + image;
}

export function ClipboardField({
  label,
  value,
  onChange,
  multiline = false,
  required,
  error,
  helperText,
  minRows = 3,
}: ClipboardFieldProps) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const parts = partsForValue(value);
  const textValue = textForValue(value);

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const item = Array.from(event.clipboardData.items).find((entry) =>
      entry.type.startsWith("image/"),
    );
    if (!item) return;
    event.preventDefault();
    const file = item.getAsFile();
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/gif", "image/webp"].includes(
        file.type,
      )
    ) {
      setPasteError("Paste a PNG, JPEG, GIF, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPasteError("Pasted image must be no larger than 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const input = inputRef.current;
      const start = input?.selectionStart ?? textValue.length;
      const end = input?.selectionEnd ?? start;
      const nextText = textValue.slice(0, start) + textValue.slice(end);
      const image = `![Pasted image](${reader.result})`;
      const textUpdatedValue = updateTextValue(value, nextText);
      const next = insertImageAtTextOffset(textUpdatedValue, start, image);
      setPasteError(null);
      onChange(next);
    };
    reader.readAsDataURL(file);
  };

  return (
    <Box className="clipboard-field">
      <TextField
        inputRef={inputRef}
        fullWidth
        label={label}
        value={textValue}
        onChange={(event) => onChange(updateTextValue(value, event.target.value))}
        onPaste={handlePaste}
        multiline={multiline}
        minRows={minRows}
        required={required}
        error={error}
        helperText={helperText}
        className="editor-field"
        sx={{
          "& textarea": {
            maxHeight: "100px",
            overflowY: "auto !important",
          },
        }}
      />
      {pasteError ? (
        <Alert severity="warning" className="paste-error">
          {pasteError}
        </Alert>
      ) : null}
      {parts.some((part) => part.type === "image") ? (
        <Box className="image-preview" aria-label={`${label} image preview`}>
          <Typography component="span" className="image-preview__label">
            <ImageRoundedIcon fontSize="small" />
            Pasted image preview
          </Typography>
          {parts.map((part, index) =>
            part.type === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${part.value.slice(0, 30)}-${index}`}
                src={part.value}
                alt={part.alt ?? "Pasted"}
              />
            ) : null,
          )}
        </Box>
      ) : null}
    </Box>
  );
}
