import React, {useMemo, useState} from 'react';
import {Bar} from 'react-chartjs-2';
import {
    Box,
    Button,
    FormField,
    Heading,
    Input,
    Text,
    initializeBlock,
} from '@airtable/blocks/ui';

const DEFAULT_SOURCES = [
    {name: 'Strom', consumption: 0, consumptionVariance: 5, price: 0, priceVariance: 5, capacity: 0, networkCharge: 0},
    {name: 'Erdgas', consumption: 0, consumptionVariance: 5, price: 0, priceVariance: 5, capacity: 0, networkCharge: 0},
    {name: 'Heizöl', consumption: 0, consumptionVariance: 5, price: 0, priceVariance: 5, capacity: 0, networkCharge: 0},
    {name: 'Biomasse', consumption: 0, consumptionVariance: 5, price: 0, priceVariance: 5, capacity: 0, networkCharge: 0},
    {name: 'Fernwärme', consumption: 0, consumptionVariance: 5, price: 0, priceVariance: 5, capacity: 0, networkCharge: 0},
];

function EnergyMonteCarloBlock() {
    const [energySources, setEnergySources] = useState(DEFAULT_SOURCES);
    const [iterations, setIterations] = useState(5000);
    const [simulationResult, setSimulationResult] = useState(null);

    const hasValidInputs = useMemo(() => {
        return energySources.some(source => source.consumption > 0 && source.price > 0);
    }, [energySources]);

    const handleInputChange = (index, field, rawValue) => {
        const numericFields = [
            'consumption',
            'consumptionVariance',
            'price',
            'priceVariance',
            'capacity',
            'networkCharge',
        ];

        const value = numericFields.includes(field) ? parseFloat(rawValue) || 0 : rawValue;

        setEnergySources(prev => {
            const updated = [...prev];
            updated[index] = {...updated[index], [field]: value};
            return updated;
        });
    };

    const handleSimulate = () => {
        const sanitizedIterations = Math.min(Math.max(parseInt(iterations, 10) || 0, 100), 50000);
        setIterations(sanitizedIterations);
        const result = runMonteCarloSimulation(energySources, sanitizedIterations);
        setSimulationResult(result);
    };

    const chartData = useMemo(() => {
        if (!simulationResult) {
            return null;
        }

        const labels = simulationResult.energyStats.map(stat => stat.name);
        const meanData = simulationResult.energyStats.map(stat => stat.meanCost);

        labels.push('Gesamt');
        meanData.push(simulationResult.totalStats.meanCost);

        return {
            labels,
            datasets: [
                {
                    label: 'Ø Gesamtkosten (€/Jahr)',
                    backgroundColor: '#4d89f9',
                    borderColor: '#1f5bd6',
                    data: meanData,
                },
            ],
        };
    }, [simulationResult]);

    return (
        <Box padding={3}>
            <Heading size="large">Monte-Carlo Simulation der Energiekosten</Heading>
            <Text marginY={2}>
                Geben Sie Verbrauch, Preis, Bandbreiten und Netzentgelte für die jeweiligen Energieträger an und starten Sie die Simulation.
                Die Bandbreiten werden als ±%-Schwankung um den angegebenen Mittelwert interpretiert und es wird eine Gleichverteilung angenommen.
            </Text>

            <Box marginY={3}>
                <Heading size="small">Eingabedaten</Heading>
                <Box as="table" width="100%" marginTop={2} className="input-table">
                    <thead>
                        <tr>
                            <th align="left">Energieträger</th>
                            <th align="right">Verbrauch (MWh/Jahr)</th>
                            <th align="right">Bandbreite Verbrauch (%)</th>
                            <th align="right">Arbeitspreis (€/MWh)</th>
                            <th align="right">Bandbreite Preis (%)</th>
                            <th align="right">Leistung (MW)</th>
                            <th align="right">Netzentgelt (€/MW)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {energySources.map((source, index) => (
                            <tr key={source.name}>
                                <td>{source.name}</td>
                                <td>
                                    <Input
                                        type="number"
                                        value={String(source.consumption)}
                                        onChange={value => handleInputChange(index, 'consumption', value)}
                                        width="100%"
                                    />
                                </td>
                                <td>
                                    <Input
                                        type="number"
                                        value={String(source.consumptionVariance)}
                                        onChange={value => handleInputChange(index, 'consumptionVariance', value)}
                                        width="100%"
                                    />
                                </td>
                                <td>
                                    <Input
                                        type="number"
                                        value={String(source.price)}
                                        onChange={value => handleInputChange(index, 'price', value)}
                                        width="100%"
                                    />
                                </td>
                                <td>
                                    <Input
                                        type="number"
                                        value={String(source.priceVariance)}
                                        onChange={value => handleInputChange(index, 'priceVariance', value)}
                                        width="100%"
                                    />
                                </td>
                                <td>
                                    <Input
                                        type="number"
                                        value={String(source.capacity)}
                                        onChange={value => handleInputChange(index, 'capacity', value)}
                                        width="100%"
                                    />
                                </td>
                                <td>
                                    <Input
                                        type="number"
                                        value={String(source.networkCharge)}
                                        onChange={value => handleInputChange(index, 'networkCharge', value)}
                                        width="100%"
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Box>
            </Box>

            <Box marginBottom={3} display="flex" alignItems="center">
                <FormField label="Anzahl Simulationen" width="25%" marginRight={2} marginBottom={0}>
                    <Input
                        type="number"
                        value={String(iterations)}
                        onChange={value => setIterations(parseInt(value, 10) || 0)}
                        width="100%"
                    />
                </FormField>
                <Button
                    onClick={handleSimulate}
                    variant="primary"
                    size="large"
                    disabled={!hasValidInputs}
                >
                    Simulation starten
                </Button>
            </Box>

            {!hasValidInputs && (
                <Text textColor="light">
                    Bitte geben Sie für mindestens einen Energieträger einen Verbrauch und einen Arbeitspreis &gt; 0 ein.
                </Text>
            )}

            {simulationResult && (
                <Box marginTop={4}>
                    <Heading size="small">Simulationsergebnisse</Heading>
                    <ResultTable simulationResult={simulationResult} />
                    <Box marginTop={4}>
                        <Heading size="small">Visualisierung (Ø Gesamtkosten)</Heading>
                        <Bar
                            data={chartData}
                            options={{
                                maintainAspectRatio: false,
                                scales: {
                                    yAxes: [
                                        {
                                            ticks: {
                                                callback: value => `${value.toLocaleString('de-DE')} €`,
                                            },
                                        },
                                    ],
                                },
                                tooltips: {
                                    callbacks: {
                                        label: tooltipItem => `${Number(tooltipItem.yLabel).toLocaleString('de-DE')} €`,
                                    },
                                },
                            }}
                            height={300}
                        />
                    </Box>
                </Box>
            )}
        </Box>
    );
}

function ResultTable({simulationResult}) {
    const {energyStats, totalStats} = simulationResult;

    const formatNumber = value => value.toLocaleString('de-DE', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    });

    const formatCurrency = value => `${value.toLocaleString('de-DE', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    })} €`;

    const rows = energyStats.map(stat => ({
        name: stat.name,
        mean: formatCurrency(stat.meanCost),
        min: formatCurrency(stat.minCost),
        max: formatCurrency(stat.maxCost),
        stdDev: `${formatNumber(stat.stdDev)} €`,
    }));

    rows.push({
        name: 'Gesamt',
        mean: formatCurrency(totalStats.meanCost),
        min: formatCurrency(totalStats.minCost),
        max: formatCurrency(totalStats.maxCost),
        stdDev: `${formatNumber(totalStats.stdDev)} €`,
    });

    return (
        <Box as="table" width="100%" className="result-table" marginTop={2}>
            <thead>
                <tr>
                    <th align="left">Energieträger</th>
                    <th align="right">Ø Gesamtkosten</th>
                    <th align="right">Minimum</th>
                    <th align="right">Maximum</th>
                    <th align="right">Standardabweichung</th>
                </tr>
            </thead>
            <tbody>
                {rows.map(row => (
                    <tr key={row.name}>
                        <td>{row.name}</td>
                        <td align="right">{row.mean}</td>
                        <td align="right">{row.min}</td>
                        <td align="right">{row.max}</td>
                        <td align="right">{row.stdDev}</td>
                    </tr>
                ))}
            </tbody>
        </Box>
    );
}

function runMonteCarloSimulation(energySources, iterations) {
    const energyStats = [];
    const totalCosts = new Array(iterations).fill(0);

    for (const source of energySources) {
        const costs = [];

        for (let i = 0; i < iterations; i++) {
            const consumptionFactor = sampleUniform(1 - source.consumptionVariance / 100, 1 + source.consumptionVariance / 100);
            const priceFactor = sampleUniform(1 - source.priceVariance / 100, 1 + source.priceVariance / 100);

            const sampledConsumption = Math.max(source.consumption * consumptionFactor, 0);
            const sampledPrice = Math.max(source.price * priceFactor, 0);

            const variableCost = sampledConsumption * sampledPrice;
            const networkCost = Math.max(source.capacity, 0) * Math.max(source.networkCharge, 0);
            const total = variableCost + networkCost;

            costs.push(total);
            totalCosts[i] += total;
        }

        energyStats.push({
            name: source.name,
            ...calculateStatistics(costs),
        });
    }

    const totalStats = calculateStatistics(totalCosts);

    return {energyStats, totalStats};
}

function sampleUniform(min, max) {
    if (!isFinite(min) || !isFinite(max) || min === max) {
        return 1;
    }

    const lower = Math.min(min, max);
    const upper = Math.max(min, max);

    return lower + Math.random() * (upper - lower);
}

function calculateStatistics(values) {
    if (values.length === 0) {
        return {
            meanCost: 0,
            minCost: 0,
            maxCost: 0,
            stdDev: 0,
        };
    }

    let sum = 0;
    let min = values[0];
    let max = values[0];

    for (const value of values) {
        sum += value;
        if (value < min) {
            min = value;
        }
        if (value > max) {
            max = value;
        }
    }

    const mean = sum / values.length;

    let varianceSum = 0;
    for (const value of values) {
        const diff = value - mean;
        varianceSum += diff * diff;
    }

    const variance = varianceSum / values.length;
    const stdDev = Math.sqrt(variance);

    return {
        meanCost: mean,
        minCost: min,
        maxCost: max,
        stdDev,
    };
}

initializeBlock(() => <EnergyMonteCarloBlock />);
