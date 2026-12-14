import { Box } from "@mui/material";

interface QuestionValueProps {
  value: string;
  imageMaxHeight?: number;
}

export function QuestionValue({
  value,
  imageMaxHeight,
}: QuestionValueProps) {
  const imagePattern = /!\[([^\]]*)\]\((data:image\/[^)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = imagePattern.exec(value)) !== null) {
    if (match.index > cursor) parts.push(value.slice(cursor, match.index));
    parts.push(
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={`${match.index}-${match[2].slice(0, 30)}`}
        src={match[2]}
        alt={match[1] || "Pasted question image"}
        style={{
          display: "block",
          ...(imageMaxHeight
            ? {
                maxWidth: "100%",
                maxHeight: imageMaxHeight,
                objectFit: "contain" as const,
              }
            : {}),
          marginBlock: imageMaxHeight ? 2 : 8,
        }}
      />,
    );
    cursor = imagePattern.lastIndex;
  }
  if (cursor < value.length || parts.length === 0)
    parts.push(value.slice(cursor));

  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        // whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        minWidth: 0,
      }}
    >
      {parts}
    </Box>
  );
}
