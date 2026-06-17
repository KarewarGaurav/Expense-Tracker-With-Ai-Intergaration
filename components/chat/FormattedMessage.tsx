import { Fragment } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

/** Render inline **bold** segments within a line. */
function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <Box component="strong" key={i} sx={{ fontWeight: 700 }}>
          {part.slice(2, -2)}
        </Box>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/**
 * Minimal, dependency-free renderer for the assistant's lightweight markdown:
 * supports **bold**, bullet lines (-, *, •) and numbered lists.
 */
export function FormattedMessage({ content }: { content: string }) {
  const lines = content.split("\n");

  return (
    <Box>
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <Box key={i} sx={{ height: 6 }} />;

        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        if (bullet) {
          return (
            <Box key={i} sx={{ display: "flex", gap: 1, pl: 0.5, mb: 0.25 }}>
              <Box component="span" sx={{ color: "primary.main", lineHeight: 1.6 }}>
                •
              </Box>
              <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                {renderInline(bullet[1])}
              </Typography>
            </Box>
          );
        }

        const numbered = line.match(/^\s*(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <Box key={i} sx={{ display: "flex", gap: 1, pl: 0.5, mb: 0.25 }}>
              <Typography
                variant="body2"
                sx={{ fontWeight: 700, lineHeight: 1.6, minWidth: 16 }}
              >
                {numbered[1]}.
              </Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                {renderInline(numbered[2])}
              </Typography>
            </Box>
          );
        }

        return (
          <Typography key={i} variant="body2" sx={{ lineHeight: 1.6, mb: 0.25 }}>
            {renderInline(line)}
          </Typography>
        );
      })}
    </Box>
  );
}
