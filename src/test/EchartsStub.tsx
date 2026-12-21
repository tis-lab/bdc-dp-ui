/**
 * Jest stand-in for echarts-for-react, wired up in jest.config.js.
 * ECharts needs a real canvas, which jsdom lacks, so this lists each slice
 * or bar as "name: value" for tests to read.
 *
 * Handles both data shapes:
 *  - items with their own names:  series.data = [{ name: "Female", value: 480 }]
 *  - plain numbers named by a category axis:  yAxis.data = ["Female"], series.data = [480]
 */
type Item = number | { name?: string; value: number; [key: string]: unknown };
type Formatter = (params: {
  name?: string;
  value: number;
  data: Item;
}) => string;
type Series = { data?: Item[]; label?: { formatter?: unknown } };
type Axis = { data?: string[]; position?: string };
type Option = {
  series?: Series | Series[];
  xAxis?: Axis | Axis[];
  yAxis?: Axis | Axis[];
};

const toList = <T,>(value: T | T[] | undefined): T[] =>
  ([] as T[]).concat(value ?? []);

const plain = (text: string) => text.replaceAll(/\{\w+\|([^}]*)\}/g, "$1");

export default function EChartsStub({ option }: { option: Option }) {
  // Horizontal bars put the categories on the y axis, vertical bars on the x axis
  const categories =
    [...toList(option.yAxis), ...toList(option.xAxis)].find(
      (axis) => axis.data?.length,
    )?.data ?? [];

  const valueLabels = toList(option.yAxis).find(
    (axis) => axis.position === "right" && axis.data?.length,
  )?.data;

  const rows = toList(option.series).flatMap((series) => {
    // Only function formatters are run; ECharts' string templates are ignored here.
    const format =
      typeof series.label?.formatter === "function"
        ? (series.label.formatter as Formatter)
        : undefined;

    return (series.data ?? []).map((item, i) => {
      const name =
        typeof item === "number" ? categories[i] : (item.name ?? categories[i]);
      const value = typeof item === "number" ? item : item.value;
      const label =
        format?.({ name, value, data: item }) ??
        (valueLabels?.[i] === undefined ? undefined : plain(valueLabels[i]));
      return { name, value, label };
    });
  });

  return (
    <ul data-testid="echarts-stub">
      {rows.map((row, i) => (
        // The bar's label, as ECharts would draw it, goes in `title`.
        <li key={i} title={row.label}>{`${row.name}: ${row.value}`}</li>
      ))}
    </ul>
  );
}
