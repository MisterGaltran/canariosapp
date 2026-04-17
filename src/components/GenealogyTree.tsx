import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect, Text as SvgText, Line } from 'react-native-svg';
import { Text, useTheme } from 'react-native-paper';
import { Bird } from '../types/bird';
import { ID } from '../types/common';

interface Props {
  rootBirdId: ID;
  birdsById: Map<ID, Bird>;
  generations?: number; // 3 (padrão) ou até 5
}

interface NodeData {
  bird: Bird | null;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Árvore genealógica em SVG. Renderiza até N gerações a partir da raiz, com
 * linhas conectando filho ao pai (topo) e à mãe (baixo). Nós vazios aparecem
 * em cinza com "?".
 */
export function GenealogyTree({ rootBirdId, birdsById, generations = 3 }: Props) {
  const theme = useTheme();
  const screenWidth = Dimensions.get('window').width - 32;
  const levels = Math.min(Math.max(generations, 1), 5);

  const nodeH = 48;
  const nodeGapY = 16;
  const totalH = levels * nodeH + (levels - 1) * nodeGapY;

  // Calcula posição de cada nó por nível. Nível 0 = raiz (1 nó), nível L tem 2^L nós.
  const nodesByLevel: NodeData[][] = [];
  for (let level = 0; level < levels; level++) {
    const count = Math.pow(2, level);
    const nodeW = (screenWidth - (count - 1) * 4) / count;
    const row: NodeData[] = [];
    for (let i = 0; i < count; i++) {
      row.push({
        bird: null,
        x: i * (nodeW + 4),
        y: level * (nodeH + nodeGapY),
        width: nodeW,
        height: nodeH,
      });
    }
    nodesByLevel.push(row);
  }

  // Preenche as aves via BFS.
  nodesByLevel[0][0].bird = birdsById.get(rootBirdId) ?? null;
  for (let level = 0; level < levels - 1; level++) {
    const row = nodesByLevel[level];
    const next = nodesByLevel[level + 1];
    for (let i = 0; i < row.length; i++) {
      const b = row[i].bird;
      const fatherId = b?.fatherId ?? null;
      const motherId = b?.motherId ?? null;
      next[i * 2].bird = fatherId ? birdsById.get(fatherId) ?? null : null;
      next[i * 2 + 1].bird = motherId ? birdsById.get(motherId) ?? null : null;
    }
  }

  return (
    <View>
      <Svg width={screenWidth} height={totalH}>
        {/* Linhas conectando gerações */}
        {nodesByLevel.slice(0, -1).map((row, level) =>
          row.map((node, i) => {
            const next = nodesByLevel[level + 1];
            const father = next[i * 2];
            const mother = next[i * 2 + 1];
            const fromX = node.x + node.width / 2;
            const fromY = node.y + node.height;
            return (
              <React.Fragment key={`lines-${level}-${i}`}>
                <Line
                  x1={fromX}
                  y1={fromY}
                  x2={father.x + father.width / 2}
                  y2={father.y}
                  stroke="#C8BFA3"
                  strokeWidth={1.5}
                />
                <Line
                  x1={fromX}
                  y1={fromY}
                  x2={mother.x + mother.width / 2}
                  y2={mother.y}
                  stroke="#C8BFA3"
                  strokeWidth={1.5}
                />
              </React.Fragment>
            );
          }),
        )}

        {/* Nós */}
        {nodesByLevel.map((row, level) =>
          row.map((node, i) => {
            const bird = node.bird;
            const label = bird
              ? `${bird.ringData.clubCode}-${bird.ringData.sequential}/${bird.ringData.year}`
              : '?';
            const fill = bird ? theme.colors.primaryContainer : '#EFEADA';
            const textColor = bird ? theme.colors.onPrimaryContainer : '#999';
            return (
              <React.Fragment key={`node-${level}-${i}`}>
                <Rect
                  x={node.x}
                  y={node.y}
                  width={node.width}
                  height={node.height}
                  rx={8}
                  fill={fill}
                  stroke={bird ? theme.colors.primary : '#D9D2BE'}
                  strokeWidth={1}
                />
                <SvgText
                  x={node.x + node.width / 2}
                  y={node.y + node.height / 2 + 4}
                  fontSize={Math.max(9, Math.min(12, node.width / 8))}
                  fontWeight="600"
                  fill={textColor}
                  textAnchor="middle"
                >
                  {label}
                </SvgText>
              </React.Fragment>
            );
          }),
        )}
      </Svg>
    </View>
  );
}
