export type DiagnosticCaseId = 'ptr-ref' | 'const' | 'template';

export interface DiagnosticCaseSpec {
  id: DiagnosticCaseId;
  label: string;
  shortDiff: string;
  rawCompilerError: string;
  plainFix: string;
  fractureShift: number;
  headline: string;
}

export interface AstNodeSpec {
  id: 'call' | 'arg' | 'candidate' | 'fix';
  code: string;
  name: string;
  role: string;
  position: [number, number, number];
  pillOffsetY: number;
  summary: string;
}

export const DIAGNOSTIC_CASES: DiagnosticCaseSpec[] = [
  {
    id: 'ptr-ref',
    label: 'Pointer → Ref',
    shortDiff: 'Packet* ≠ const Packet&',
    rawCompilerError:
      "error: no matching function for call to 'dispatch(Packet*)' — note: candidate function not viable: no known conversion from 'Packet*' to 'const Packet&' for 1st argument",
    plainFix:
      'Dereference the pointer (*pkt) at the call site. dispatch() expects a read-only reference (const Packet&), not a raw memory address.',
    fractureShift: 0.14,
    headline: 'ARG #1 MISMATCH // PACKET* → CONST PACKET&',
  },
  {
    id: 'const',
    label: 'Dropped Const',
    shortDiff: 'const Buffer ≠ Buffer&',
    rawCompilerError:
      "error: binding reference of type 'Buffer&' to 'const Buffer' discards qualifiers — note: initializing argument 1 of 'void normalize(Buffer&)'",
    plainFix:
      'A read-only const Buffer cannot bind to a mutable Buffer& parameter. Mark normalize(const Buffer&) read-only or clone before mutating.',
    fractureShift: 0.22,
    headline: 'QUALIFIER LOSS // CONST BUFFER → BUFFER&',
  },
  {
    id: 'template',
    label: 'Template Deduction',
    shortDiff: 'T: int ≠ double',
    rawCompilerError:
      "error: no matching function for call to 'clamp(int, double, double)' — note: template argument deduction/substitution failed: deduced conflicting types for parameter 'T'",
    plainFix:
      'Template parameter T cannot resolve to both int and double at once. Specify clamp<double>(val, lo, hi) or promote the first operand.',
    fractureShift: 0.3,
    headline: 'DEDUCTION CONFLICT // T: INT VS DOUBLE',
  },
];

export const AST_NODES: AstNodeSpec[] = [
  {
    id: 'call',
    code: 'AST-01',
    name: 'CallExpr Root',
    role: 'CALL SITE',
    position: [-1.25, 1.56, 0],
    pillOffsetY: 0.56,
    summary: 'Extracts the invoked identifier, source span, and resolved argument type tuple directly from the compiler diagnostic stream.',
  },
  {
    id: 'arg',
    code: 'AST-02',
    name: 'Offending Argument',
    role: 'TYPE FRACTURE',
    position: [-0.52, 0.42, 0.42],
    pillOffsetY: 0.58,
    summary: 'Pinpoints the exact operand index where implicit conversion, const-qualification, or template parameter deduction fails.',
  },
  {
    id: 'candidate',
    code: 'SIG-01',
    name: 'Candidate Signature',
    role: 'OVERLOAD MATCH',
    position: [1.72, 1.18, 0],
    pillOffsetY: 0.62,
    summary: 'Ranks compiler note blocks to surface the single closest viable overload signature instead of dumping dozens of template instantiations.',
  },
  {
    id: 'fix',
    code: 'FIX-01',
    name: 'Inline Fix Synthesizer',
    role: 'VS CODE ACTION',
    position: [1.72, 0.28, 0],
    pillOffsetY: 0.54,
    summary: 'Distills the AST mismatch into a two-line human explanation and minimal code-change suggestion inside the VS Code Problems & Hover panel.',
  },
];
