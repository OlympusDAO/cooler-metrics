import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "app/components/ui/card";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "app/components/ui/chart";
import type { ChartConfig } from "app/components/ui/chart";
import { useUtilizationQuery, useClearinghousesQuery } from "app/types/graphql";
import { useQueries } from "@tanstack/react-query";

const formatUSD = (value: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

function formatDate(timestamp: string): string {
  try {
    const timestampNum = Number(timestamp);
    if (isNaN(timestampNum) || timestampNum <= 0) {
      console.warn("Invalid timestamp value:", timestamp);
      return "";
    }
    // Convert from microseconds to milliseconds by dividing by 1000
    const date = new Date(timestampNum / 1000);
    if (date.toString() === "Invalid Date") {
      console.warn("Invalid date from timestamp:", timestamp);
      return "";
    }
    return date.toISOString().split("T")[0];
  } catch (error) {
    console.error("Error converting timestamp:", timestamp, error);
    return "";
  }
}

const UtilizationChart = () => {
  const { data: clearinghousesData, isLoading: clearinghousesLoading } =
    useClearinghousesQuery();
  const clearinghouses = clearinghousesData?.clearinghouses ?? [];

  const utilizationQueries = useQueries({
    queries: clearinghouses.map((ch) => ({
      queryKey: ["utilization", ch.address],
      queryFn: () =>
        useUtilizationQuery.fetcher({ clearinghouseAddress: ch.address })(),
      enabled: !clearinghousesLoading,
    })),
  });

  const isLoading =
    clearinghousesLoading ||
    utilizationQueries.some((query) => query.isLoading);
  const hasError = utilizationQueries.some((query) => query.error);

  if (isLoading) return null;
  if (hasError) return null;
  if (clearinghouses.length === 0) return null;

  // First, collect all dates and create a mapping of last known values per clearinghouse per date
  const allDates = new Set<string>();
  const valuesByDate = new Map<
    string,
    Map<
      string,
      {
        principalReceivables: number;
        interestReceivables: number;
        sReserveInReserveBalance: number;
        treasurySReserveInReserveBalance: number;
        reserveBalance: number;
        treasuryReserveBalance: number;
      }
    >
  >();

  // First pass: collect all dates and organize raw values by date
  utilizationQueries.forEach((query, index) => {
    const clearinghouse = clearinghouses[index];
    if (!clearinghouse?.address || !query.data) return;

    const snapshots = query.data.clearinghouseSnapshotStats_collection;
    snapshots.forEach((snapshot) => {
      const date = formatDate(snapshot.timestamp.toString());
      if (!date) return;

      allDates.add(date);

      if (!valuesByDate.has(date)) {
        valuesByDate.set(date, new Map());
      }

      const values = {
        principalReceivables:
          parseFloat(snapshot.totalPrincipalReceivables.toString()) || 0,
        interestReceivables:
          parseFloat(snapshot.totalInterestReceivables.toString()) || 0,
        sReserveInReserveBalance:
          parseFloat(snapshot.sReserveInReserveBalance.toString()) || 0,
        treasurySReserveInReserveBalance:
          parseFloat(snapshot.treasurySReserveInReserveBalance.toString()) || 0,
        reserveBalance: parseFloat(snapshot.reserveBalance.toString()) || 0,
        treasuryReserveBalance:
          parseFloat(snapshot.treasuryReserveBalance.toString()) || 0,
      };

      valuesByDate.get(date)!.set(clearinghouse.address, values);
    });
  });

  // Sort dates chronologically (oldest to newest)
  const sortedDates = Array.from(allDates).sort(
    (a, b) => new Date(a).getTime() - new Date(b).getTime()
  );

  // Create the final data structure with carried forward values
  const allData = new Map<
    string,
    {
      date: string;
      totalPrincipalReceivables: number;
      totalInterestReceivables: number;
      sReserveInReserveBalance: number;
      treasurySReserveInReserveBalance: number;
      reserveBalance: number;
      treasuryReserveBalance: number;
      byAddress: Record<
        string,
        {
          principalReceivables: number;
          interestReceivables: number;
          sReserveInReserveBalance: number;
          treasurySReserveInReserveBalance: number;
          reserveBalance: number;
          treasuryReserveBalance: number;
        }
      >;
    }
  >();

  // Keep track of last known values for each clearinghouse as we process chronologically
  const lastKnownValues = new Map<
    string,
    {
      principalReceivables: number;
      interestReceivables: number;
      sReserveInReserveBalance: number;
      treasurySReserveInReserveBalance: number;
      reserveBalance: number;
      treasuryReserveBalance: number;
    }
  >();

  // Second pass: process each date chronologically (oldest to newest) and only use past values
  sortedDates.forEach((date) => {
    const dateData = {
      date,
      totalPrincipalReceivables: 0,
      totalInterestReceivables: 0,
      sReserveInReserveBalance: 0,
      treasurySReserveInReserveBalance: 0,
      reserveBalance: 0,
      treasuryReserveBalance: 0,
      byAddress: {} as Record<
        string,
        {
          principalReceivables: number;
          interestReceivables: number;
          sReserveInReserveBalance: number;
          treasurySReserveInReserveBalance: number;
          reserveBalance: number;
          treasuryReserveBalance: number;
        }
      >,
    };

    // For each date, process each clearinghouse
    clearinghouses.forEach((clearinghouse) => {
      if (!clearinghouse?.address) return;

      const address = clearinghouse.address;
      const valuesForDate = valuesByDate.get(date)?.get(address);

      let values;
      if (valuesForDate) {
        // Use actual values from this date
        values = valuesForDate;
        // Update last known values since we're processing chronologically
        lastKnownValues.set(address, values);
      } else {
        // Use last known values from the past
        values = lastKnownValues.get(address);
      }

      if (values) {
        // Store individual clearinghouse data
        dateData.byAddress[address] = values;

        // Update totals
        dateData.totalPrincipalReceivables += values.principalReceivables;
        dateData.totalInterestReceivables += values.interestReceivables;
        dateData.sReserveInReserveBalance += values.sReserveInReserveBalance;
        dateData.treasurySReserveInReserveBalance +=
          values.treasurySReserveInReserveBalance;
        dateData.reserveBalance += values.reserveBalance;
        dateData.treasuryReserveBalance += values.treasuryReserveBalance;
      }
    });

    allData.set(date, dateData);
  });

  // Convert to array and ensure chronological order for display
  const chartData = Array.from(allData.values());

  // Calculate total capacity from the latest data point
  const lastDataPoint = chartData[chartData.length - 1];
  const capacityRemaining = lastDataPoint
    ? lastDataPoint.sReserveInReserveBalance +
      lastDataPoint.treasurySReserveInReserveBalance +
      lastDataPoint.reserveBalance +
      lastDataPoint.treasuryReserveBalance
    : 0;

  const chartConfig = {
    totalPrincipalReceivables: {
      label: "Amount Borrowed",
      color: "hsl(var(--chart-1))",
    },
    totalInterestReceivables: {
      label: "Interest Due",
      color: "hsl(var(--chart-2))",
    },
  } satisfies ChartConfig;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Protocol Utilization</CardTitle>
        <div className="text-sm text-muted-foreground">
          Capacity Remaining: {formatUSD(capacityRemaining)}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <ChartContainer config={chartConfig}>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart
              data={chartData}
              margin={{ top: 0, right: 10, bottom: 0, left: 12 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(value) => value.split("-").slice(1).join("/")}
                tickLine={false}
                axisLine={false}
              />
              <YAxis tickFormatter={formatUSD} />
              <ChartTooltip
                content={<ChartTooltipContent />}
                formatter={(value: number, name: string, props: any) => {
                  const date = props.payload.date;
                  const data = allData.get(date);
                  if (!data) return [formatUSD(value), name];

                  // Add breakdown by clearinghouse in tooltip
                  const breakdown = Object.entries(data.byAddress)
                    .map(([address, values]) => ({
                      address,
                      value:
                        name === "Amount Borrowed"
                          ? values.principalReceivables
                          : values.interestReceivables,
                    }))
                    .filter((item) => item.value > 0)
                    .sort((a, b) => b.value - a.value); // Sort by value, highest first

                  return [
                    <div className="space-y-2 mb-4 border-t border-white/10 pt-4 w-full">
                      {name}
                      <div className="font-medium">{formatUSD(value)}</div>
                      {breakdown.length > 0 && (
                        <div className="pt-2 space-y-1">
                          {breakdown.map(({ address, value }) => (
                            <div
                              key={address}
                              className="flex justify-between gap-4 text-xs"
                            >
                              <span className="text-muted-foreground font-mono">
                                {address.slice(0, 6)}...{address.slice(-4)}
                              </span>
                              <span className="font-medium tabular-nums">
                                {formatUSD(value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>,
                  ];
                }}
              />
              <ChartLegend content={<ChartLegendContent />} />
              {Object.entries(chartConfig).map(([key, config]) => (
                <Line
                  key={key}
                  type="monotone"
                  name={config.label}
                  dataKey={key}
                  stroke={`var(--color-${key})`}
                  strokeWidth={2}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
};

export default UtilizationChart;
