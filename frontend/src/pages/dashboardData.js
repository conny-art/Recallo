export const SUBJECTS = [
  {
    code: 'CSIT321',
    name: 'Applications Development',
    description: 'Applications Development and Emerging Technology',
    topics: [
      { title: 'Entity Relationship Diagrams & Attributes', description: 'Entities, attributes, and relationships', score: 90 },
      { title: 'UML Use Case & Activity Diagrams', description: 'Modeling requirements and workflows', score: 60 },
      { title: 'Class Diagrams & Object Modeling', description: 'Classes, properties, and object relationships', score: 75 },
    ],
  },
  {
    code: 'CSIT301',
    name: 'Data Structures & Algorithms',
    description: 'Data Structures and Algorithm Analysis',
    topics: [
      { title: 'Sorting & Searching Algorithms', description: 'Common algorithms and their complexity', score: 85 },
      { title: 'Trees & Graph Traversal', description: 'Tree structures and graph search', score: 55 },
    ],
  },
];

export const ASSESSMENTS = [
  { title: 'Diagram Fundamentals', subject: 'CSIT321', topic: 'Entity Relationship Diagrams & Attributes', questions: 10, score: 90 },
  { title: 'Algorithm Check-in', subject: 'CSIT301', topic: 'Sorting & Searching Algorithms', questions: 8, score: 75 },
];

export const MATERIALS = [
  { title: 'ERD lecture notes.pdf', topic: 'Entity Relationship Diagrams & Attributes', location: 'CSIT321 / Week 2' },
  { title: 'Sorting algorithms.pdf', topic: 'Sorting & Searching Algorithms', location: 'CSIT301 / Week 4' },
];

export const ANSWER_OPTIONS = [
  { key: 'A', text: 'Find a particular item in a collection.' },
  { key: 'B', text: 'Arrange items in a specific order.', correct: true },
  { key: 'C', text: 'Compress a file to use less storage.' },
  { key: 'D', text: 'Connect related nodes in a graph.' },
];

export function getStatus(score) {
  if (score >= 85) return { label: 'Mastered', className: 'status-mastered' };
  if (score < 70) return { label: 'Needs Review', className: 'status-review' };
  return { label: 'In Progress', className: 'status-progress' };
}
