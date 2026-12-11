export interface SamplePYQSeed {
  title: string;
  subjectOrSemester: string;
  rawText: string;
}

export const SAMPLE_SYLLABUS = `Course: Engineering Thermodynamics & Heat Power

Module 1: Fundamental Concepts & First Law of Thermodynamics
- Thermodynamic Systems, Control Volume, and State
- Properties of Thermodynamic Systems (Intensive and Extensive)
- Thermodynamic Processes and Equilibrium
- First Law of Thermodynamics for Closed and Open Systems
- Steady Flow Energy Equation (SFEE)

Module 2: Second Law of Thermodynamics & Entropy
- Kelvin-Planck and Clausius Statements
- Carnot Cycle and Carnot Theorem
- Entropy and Clausius Inequality
- Entropy Generation and Irreversibility

Module 3: Gas & Vapour Power Cycles
- Otto Cycle and Diesel Cycle
- Brayton Cycle for Gas Turbines
- Rankine Cycle for Steam Power Plants
- Regenerative and Reheat Rankine Cycles

Module 4: Properties of Pure Substances & Steam
- Phase Change and P-v-T Surfaces
- Dryness Fraction and Steam Tables
- Mollier Diagram and Throttling Calorimeter`;

export const SAMPLE_PYQS: SamplePYQSeed[] = [
  {
    title: '2024 End Semester Examination',
    subjectOrSemester: 'Mechanical Engg • Semester 3',
    rawText: `Q1. (a) State the first law of thermodynamics for a closed system undergoing a cyclic process.
(b) Explain the intensive and extensive properties of a thermodynamic system with suitable examples.

Q2. Derive the Steady Flow Energy Equation (SFEE) and apply it to a steam turbine and a nozzle.

Q3. (a) State the Kelvin-Planck and Clausius statements of the second law of thermodynamics and prove their equivalence.
(b) Explain the Carnot cycle with neat P-V and T-S diagrams.

Q4. Compare Otto cycle and Diesel cycle on the basis of compression ratio and thermal efficiency.

Q5. Explain the Rankine cycle with a schematic diagram and discuss the effect of superheating on cycle efficiency.

Q6. Discuss availability and exergy destruction in an industrial steam boiler.`,
  },
  {
    title: '2023 End Semester Examination',
    subjectOrSemester: 'Mechanical Engg • Semester 3',
    rawText: `Q1. Explain the first law of thermodynamics and define internal energy as a property of a system.

Q2. Differentiate between reversible and irreversible thermodynamic processes with examples.

Q3. What is entropy? State and prove the Clausius inequality for a general thermodynamic cycle.

Q4. A Carnot engine operates between source and sink temperatures of 800 K and 300 K. Calculate its thermal efficiency and heat rejected if 500 kJ of heat is supplied.

Q5. Explain the working principle of a throttling calorimeter used to measure the dryness fraction of wet steam.`,
  },
  {
    title: '2022 End Semester Examination',
    subjectOrSemester: 'Mechanical Engg • Semester 3',
    rawText: `Q1. (a) Define a thermodynamic system and classify open, closed, and isolated systems.
(b) Write the Steady Flow Energy Equation and state the assumptions made in deriving it.

Q2. Discuss the limitations of the first law of thermodynamics and explain how the second law addresses them.

Q3. Sketch the Brayton cycle on P-V and T-S planes and derive an expression for its air-standard efficiency.

Q4. Explain regenerative and reheat Rankine cycles and state their advantages in steam power plants.

Q5. Define dryness fraction and explain how a Mollier diagram is used to determine steam properties.

Q6. State the zeroth law of thermodynamics and explain its significance in temperature measurement.`,
  },
];
