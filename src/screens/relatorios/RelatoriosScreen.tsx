import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text, Card, Menu, Button, useTheme, SegmentedButtons } from 'react-native-paper';
import Svg, { Rect, Line, Text as SvgText, G } from 'react-native-svg';
import { useBirds } from '../../contexts/BirdsContext';
import {
  computeMonthlyReport,
  sumYear,
  MONTH_LABELS_BR,
  getAvailableYears,
  MonthlyBuckets,
  computeFinancialReport,
  computeExpenseReport,
  computeIncomeStatement,
  formatBRL,
} from '../../utils/reports';
import { formatBR } from '../../utils/dates';
import { useExpenses } from '../../contexts/ExpensesContext';

type MetricKey = keyof MonthlyBuckets;

const METRIC_LABELS: Record<MetricKey, string> = {
  nascimentos: 'Nascimentos',
  vendas: 'Vendas',
  obitos: 'Óbitos',
  fugas: 'Fugas',
  roubos: 'Roubos',
};

const METRIC_COLORS: Record<MetricKey, string> = {
  nascimentos: '#D9A404',
  vendas: '#5B8C3E',
  obitos: '#888888',
  fugas: '#E29522',
  roubos: '#B3261E',
};

export function RelatoriosScreen() {
  const theme = useTheme();
  const { birds } = useBirds();

  const years = useMemo(() => getAvailableYears(birds), [birds]);
  const [year, setYear] = useState(years[0] ?? new Date().getUTCFullYear());
  const [metric, setMetric] = useState<MetricKey>('nascimentos');
  const [yearMenu, setYearMenu] = useState(false);

  const { expenses } = useExpenses();

  const report = useMemo(() => computeMonthlyReport(birds, year), [birds, year]);
  const totals = useMemo(() => sumYear(report), [report]);
  const financial = useMemo(() => computeFinancialReport(birds, year), [birds, year]);
  const expenseReport = useMemo(() => computeExpenseReport(expenses, year), [expenses, year]);
  const dre = useMemo(
    () => computeIncomeStatement(financial.totalRevenue, expenseReport.totalExpense),
    [financial, expenseReport],
  );

  const revenueSeries = useMemo(() => {
    return MONTH_LABELS_BR.map((_, i) => {
      const k = `${year}-${String(i + 1).padStart(2, '0')}`;
      return financial.monthlyRevenue[k] ?? 0;
    });
  }, [financial, year]);
  const maxRevenue = Math.max(1, ...revenueSeries);

  const series = useMemo(() => {
    return MONTH_LABELS_BR.map((_, i) => {
      const k = `${year}-${String(i + 1).padStart(2, '0')}`;
      return report[metric][k] ?? 0;
    });
  }, [report, metric, year]);

  const maxValue = Math.max(1, ...series);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.container}>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
          <Menu
            visible={yearMenu}
            onDismiss={() => setYearMenu(false)}
            anchor={
              <Button mode="outlined" icon="calendar" onPress={() => setYearMenu(true)}>
                {year}
              </Button>
            }
          >
            {years.map((y) => (
              <Menu.Item
                key={y}
                title={String(y)}
                onPress={() => {
                  setYear(y);
                  setYearMenu(false);
                }}
              />
            ))}
          </Menu>
        </View>

        <View style={styles.totals}>
          <TotalCard label="Nascim." value={totals.nascimentos} color={METRIC_COLORS.nascimentos} />
          <TotalCard label="Vendas" value={totals.vendas} color={METRIC_COLORS.vendas} />
          <TotalCard label="Óbitos" value={totals.obitos} color={METRIC_COLORS.obitos} />
        </View>
        <View style={styles.totals}>
          <TotalCard label="Fugas" value={totals.fugas} color={METRIC_COLORS.fugas} />
          <TotalCard label="Roubos" value={totals.roubos} color={METRIC_COLORS.roubos} />
          <View style={{ flex: 1 }} />
        </View>

        <Text variant="titleMedium" style={{ fontWeight: '700', marginTop: 12, marginBottom: 8 }}>
          Evolução mensal
        </Text>

        <SegmentedButtons
          value={metric}
          onValueChange={(v) => setMetric(v as MetricKey)}
          density="small"
          buttons={[
            { value: 'nascimentos', label: 'Nasc.' },
            { value: 'vendas', label: 'Vendas' },
            { value: 'obitos', label: 'Óbitos' },
          ]}
          style={{ marginBottom: 12 }}
        />

        <Card mode="outlined">
          <Card.Content>
            <MonthlyBarChart
              series={series}
              maxValue={maxValue}
              color={METRIC_COLORS[metric]}
            />
          </Card.Content>
        </Card>

        <Text variant="titleMedium" style={{ fontWeight: '700', marginTop: 24, marginBottom: 8 }}>
          Financeiro
        </Text>

        <View style={styles.totals}>
          <TotalCard
            label="Receita"
            value={formatBRL(financial.totalRevenue)}
            color="#5B8C3E"
            small
          />
          <TotalCard
            label="Vendas"
            value={String(financial.totalSales)}
            color="#8B5A2B"
            small
          />
          <TotalCard
            label="Ticket médio"
            value={formatBRL(financial.averagePrice)}
            color="#D9A404"
            small
          />
        </View>

        {financial.topSale && (
          <Card mode="outlined" style={{ marginTop: 8 }}>
            <Card.Content>
              <Text variant="labelSmall" style={{ color: '#666' }}>MAIOR VENDA DO ANO</Text>
              <Text variant="titleMedium" style={{ fontWeight: '700' }}>
                {formatBRL(financial.topSale.price)}
              </Text>
              <Text variant="bodySmall" style={{ color: '#555', marginTop: 2 }}>
                {financial.topSale.ringLabel} • {formatBR(financial.topSale.date)}
                {financial.topSale.buyer ? ` • ${financial.topSale.buyer}` : ''}
              </Text>
            </Card.Content>
          </Card>
        )}

        <Text variant="bodyMedium" style={{ marginTop: 12, marginBottom: 8, color: '#555' }}>
          Receita mensal
        </Text>
        <Card mode="outlined">
          <Card.Content>
            <MonthlyBarChart
              series={revenueSeries}
              maxValue={maxRevenue}
              color="#5B8C3E"
              formatValue={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)))}
            />
          </Card.Content>
        </Card>

        <Text variant="titleMedium" style={{ fontWeight: '700', marginTop: 24, marginBottom: 8 }}>
          DRE — Demonstrativo de Resultado
        </Text>

        <Card mode="elevated" style={{ marginBottom: 12 }}>
          <Card.Content>
            <DreRow label="Receita" value={dre.revenue} color="#5B8C3E" />
            <DreRow label="Despesas" value={-dre.expense} color="#B3261E" />
            <View style={styles.divider} />
            <DreRow
              label={dre.profit >= 0 ? 'Lucro' : 'Prejuízo'}
              value={dre.profit}
              bold
              color={dre.profit >= 0 ? '#2E6BD9' : '#B3261E'}
            />
            <Text variant="bodySmall" style={{ color: '#666', marginTop: 6 }}>
              Margem: {(dre.margin * 100).toFixed(1)}%
            </Text>
          </Card.Content>
        </Card>

        {expenseReport.topCategory && (
          <Card mode="outlined" style={{ marginBottom: 8 }}>
            <Card.Content>
              <Text variant="labelSmall" style={{ color: '#666' }}>CATEGORIA COM MAIOR GASTO</Text>
              <Text variant="titleMedium" style={{ fontWeight: '700' }}>
                {expenseReport.topCategory.label} — {formatBRL(expenseReport.topCategory.amount)}
              </Text>
            </Card.Content>
          </Card>
        )}

        {Object.keys(expenseReport.byCategory).length > 0 && (
          <>
            <Text variant="bodyMedium" style={{ marginTop: 12, marginBottom: 8, color: '#555' }}>
              Despesas por categoria
            </Text>
            <Card mode="outlined">
              <Card.Content>
                {Object.entries(expenseReport.byCategory)
                  .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
                  .map(([cat, amount]) => (
                    <DreRow
                      key={cat}
                      label={cat}
                      value={-(amount ?? 0)}
                      color="#B3261E"
                    />
                  ))}
              </Card.Content>
            </Card>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function DreRow({
  label,
  value,
  color,
  bold,
}: {
  label: string;
  value: number;
  color: string;
  bold?: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
      <Text variant={bold ? 'titleMedium' : 'bodyMedium'} style={{ color: '#333' }}>
        {label}
      </Text>
      <Text
        variant={bold ? 'titleMedium' : 'bodyMedium'}
        style={{ color, fontWeight: bold ? '700' : '600' }}
      >
        {formatBRL(value)}
      </Text>
    </View>
  );
}

function TotalCard({
  label,
  value,
  color,
  small,
}: {
  label: string;
  value: number | string;
  color: string;
  small?: boolean;
}) {
  return (
    <Card style={[styles.totalCard, { borderLeftColor: color }]} mode="elevated">
      <Card.Content>
        <Text variant="labelSmall" style={{ color: '#666' }}>{label}</Text>
        <Text
          variant={small ? 'titleMedium' : 'headlineSmall'}
          style={{ fontWeight: '700', color }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {typeof value === 'number' ? value : value}
        </Text>
      </Card.Content>
    </Card>
  );
}

function MonthlyBarChart({
  series,
  maxValue,
  color,
  formatValue,
}: {
  series: number[];
  maxValue: number;
  color: string;
  formatValue?: (v: number) => string;
}) {
  const width = Dimensions.get('window').width - 64;
  const height = 200;
  const paddingLeft = 24;
  const paddingBottom = 24;
  const chartW = width - paddingLeft;
  const chartH = height - paddingBottom;
  const barWidth = chartW / 12 - 4;

  // Ticks no eixo Y (0, maxValue/2, maxValue)
  const ticks = [0, Math.ceil(maxValue / 2), maxValue];

  return (
    <Svg width={width} height={height}>
      {/* Grid horizontal */}
      {ticks.map((t) => {
        const y = chartH - (t / maxValue) * chartH;
        return (
          <G key={t}>
            <Line x1={paddingLeft} x2={width} y1={y} y2={y} stroke="#EEE" strokeWidth={1} />
            <SvgText x={0} y={y + 4} fontSize={10} fill="#999">
              {formatValue ? formatValue(t) : t}
            </SvgText>
          </G>
        );
      })}

      {/* Barras */}
      {series.map((v, i) => {
        const x = paddingLeft + i * (chartW / 12) + 2;
        const h = (v / maxValue) * chartH;
        const y = chartH - h;
        return (
          <G key={i}>
            <Rect x={x} y={y} width={barWidth} height={h} fill={color} rx={3} />
            <SvgText
              x={x + barWidth / 2}
              y={height - 8}
              fontSize={10}
              fill="#666"
              textAnchor="middle"
            >
              {MONTH_LABELS_BR[i]}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  totals: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  totalCard: { flex: 1, borderLeftWidth: 4 },
  divider: { height: 1, backgroundColor: '#E0DAC5', marginVertical: 6 },
});
