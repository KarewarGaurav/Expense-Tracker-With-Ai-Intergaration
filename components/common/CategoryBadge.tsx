import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { getCategoryIcon } from "@/lib/constants/categories";

interface Props {
  name: string;
  icon: string;
  color: string;
  showLabel?: boolean;
  size?: number;
}

/** Rounded icon chip representing a category. */
export function CategoryBadge({
  name,
  icon,
  color,
  showLabel = true,
  size = 36,
}: Props) {
  const Icon = getCategoryIcon(icon);
  return (
    <Stack direction="row" spacing={1.25} alignItems="center">
      <Box
        sx={{
          width: size,
          height: size,
          borderRadius: 2,
          display: "grid",
          placeItems: "center",
          bgcolor: `${color}1A`,
          color,
          flexShrink: 0,
        }}
      >
        <Icon sx={{ fontSize: size * 0.55 }} />
      </Box>
      {showLabel && (
        <Typography variant="body2" fontWeight={500} noWrap>
          {name}
        </Typography>
      )}
    </Stack>
  );
}
