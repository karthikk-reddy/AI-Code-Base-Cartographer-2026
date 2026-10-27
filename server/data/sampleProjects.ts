import { Project, FileNode, SymbolItem, GraphData, DataFlowRoute, QualityFinding, SecurityFinding, DocumentationSection } from '../../src/types/index.js';

export interface ProjectData {
  project: Project;
  files: Record<string, string>; // path -> content
  fileTree: FileNode[];
  symbols: SymbolItem[];
  graph: GraphData;
  dataFlowRoutes: DataFlowRoute[];
  qualityFindings: QualityFinding[];
  securityFindings: SecurityFinding[];
  documentation: DocumentationSection[];
}

export const SAMPLE_PROJECTS: Record<string, ProjectData> = {
  'cartocommerce': {
    project: {
      id: 'cartocommerce',
      name: 'CartoCommerce Engine',
      description: 'Distributed e-commerce backend with order state machines, payment gateway adapters, inventory reservation, and webhooks.',
      source: 'demo',
      repoUrl: 'https://github.com/cartocommerce/cartocommerce-core',
      branch: 'main',
      createdAt: '2026-09-15T10:00:00Z',
      lastAnalyzed: '2026-10-09T07:15:00Z',
      status: 'ready',
      isDemo: true,
      stats: {
        totalFiles: 28,
        totalLines: 3420,
        totalSymbols: 142,
        totalDependencies: 86,
        totalIssues: 11,
        maintainabilityIndex: 78,
        avgComplexity: 4.8,
        languages: [
          { name: 'TypeScript', percentage: 72, filesCount: 20, color: '#3178c6' },
          { name: 'JavaScript', percentage: 14, filesCount: 4, color: '#f7df1e' },
          { name: 'SQL', percentage: 10, filesCount: 3, color: '#e38c00' },
          { name: 'JSON', percentage: 4, filesCount: 1, color: '#292929' }
        ],
        severityBreakdown: {
          critical: 1,
          high: 3,
          medium: 4,
          low: 3
        }
      }
    },
    files: {
      'src/server.ts': `import express from 'express';
import cors from 'cors';
import { orderRouter } from './routes/order.routes';
import { paymentRouter } from './routes/payment.routes';
import { inventoryRouter } from './routes/inventory.routes';
import { authMiddleware } from './middleware/auth.middleware';
import { errorHandler } from './middleware/error.middleware';
import { config } from './config/env';
import { logger } from './utils/logger';

const app = express();

app.use(cors());
app.use(express.json());

// Public health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', version: '2.4.1', timestamp: new Date().toISOString() });
});

// Protected API routes
app.use('/api/orders', authMiddleware, orderRouter);
app.use('/api/payments', authMiddleware, paymentRouter);
app.use('/api/inventory', authMiddleware, inventoryRouter);

// Global Error Handler
app.use(errorHandler);

const PORT = config.PORT || 4000;
app.listen(PORT, () => {
  logger.info(\`CartoCommerce API listening on port \${PORT}\`);
});

export default app;
`,
      'src/routes/order.routes.ts': `import { Router } from 'express';
import { OrderController } from '../controllers/order.controller';
import { validateOrderPayload } from '../middleware/validation.middleware';

export const orderRouter = Router();
const controller = new OrderController();

orderRouter.post('/', validateOrderPayload, (req, res, next) => controller.createOrder(req, res, next));
orderRouter.get('/:id', (req, res, next) => controller.getOrderById(req, res, next));
orderRouter.patch('/:id/cancel', (req, res, next) => controller.cancelOrder(req, res, next));
orderRouter.post('/:id/checkout', (req, res, next) => controller.checkoutOrder(req, res, next));
`,
      'src/controllers/order.controller.ts': `import { Request, Response, NextFunction } from 'express';
import { OrderService } from '../services/order.service';
import { PaymentGatewayService } from '../services/payment-gateway.service';
import { InventoryService } from '../services/inventory.service';
import { logger } from '../utils/logger';

export class OrderController {
  private orderService: OrderService;
  private paymentService: PaymentGatewayService;
  private inventoryService: InventoryService;

  constructor() {
    this.orderService = new OrderService();
    this.paymentService = new PaymentGatewayService();
    this.inventoryService = new InventoryService();
  }

  async createOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, customerId, shippingAddress } = req.body;
      logger.info('Creating order for customer', { customerId, itemCount: items.length });

      // Reserve inventory items
      const reservation = await this.inventoryService.reserveStock(items);
      if (!reservation.success) {
        return res.status(409).json({ error: 'Insufficient inventory', details: reservation.failedItems });
      }

      const order = await this.orderService.createOrderRecord({
        customerId,
        items,
        shippingAddress,
        reservationId: reservation.reservationId,
        status: 'PENDING_PAYMENT'
      });

      return res.status(201).json({ success: true, order });
    } catch (err) {
      next(err);
    }
  }

  async getOrderById(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await this.orderService.findOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      return res.json(order);
    } catch (err) {
      next(err);
    }
  }

  async checkoutOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const { paymentMethodId, currency } = req.body;
      const orderId = req.params.id;

      const order = await this.orderService.findOrder(orderId);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      const paymentResult = await this.paymentService.processCharge({
        orderId,
        amount: order.totalAmount,
        currency: currency || 'USD',
        paymentMethodId
      });

      if (paymentResult.status === 'SUCCESS') {
        const confirmedOrder = await this.orderService.transitionStatus(orderId, 'CONFIRMED');
        return res.json({ success: true, order: confirmedOrder, transactionId: paymentResult.transactionId });
      } else {
        return res.status(402).json({ error: 'Payment declined', reason: paymentResult.declineCode });
      }
    } catch (err) {
      next(err);
    }
  }

  async cancelOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await this.orderService.cancelOrder(req.params.id);
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
}
`,
      'src/services/order.service.ts': `import { Database } from '../db/connection';
import { OrderStateMachine } from './order-state-machine';
import { logger } from '../utils/logger';

export interface CreateOrderDTO {
  customerId: string;
  items: Array<{ sku: string; quantity: number; unitPrice: number }>;
  shippingAddress: string;
  reservationId: string;
  status: string;
}

export class OrderService {
  private db: Database;
  private stateMachine: OrderStateMachine;

  constructor() {
    this.db = Database.getInstance();
    this.stateMachine = new OrderStateMachine();
  }

  async createOrderRecord(dto: CreateOrderDTO) {
    const totalAmount = dto.items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
    const orderId = 'ord_' + Math.random().toString(36).substring(2, 9);

    const query = \`
      INSERT INTO orders (id, customer_id, total_amount, status, reservation_id, created_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *
    \`;

    const result = await this.db.query(query, [orderId, dto.customerId, totalAmount, dto.status, dto.reservationId]);
    return result.rows[0];
  }

  async findOrder(orderId: string) {
    const res = await this.db.query('SELECT * FROM orders WHERE id = $1', [orderId]);
    return res.rows[0] || null;
  }

  async transitionStatus(orderId: string, targetStatus: string) {
    const order = await this.findOrder(orderId);
    if (!order) throw new Error('Order not found');

    const isValid = this.stateMachine.canTransition(order.status, targetStatus);
    if (!isValid) {
      throw new Error(\`Invalid transition from \${order.status} to \${targetStatus}\`);
    }

    const res = await this.db.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [targetStatus, orderId]
    );
    return res.rows[0];
  }

  async cancelOrder(orderId: string) {
    return this.transitionStatus(orderId, 'CANCELLED');
  }
}
`,
      'src/services/payment-gateway.service.ts': `import axios from 'axios';
import { config } from '../config/env';
import { logger } from '../utils/logger';

export interface ChargePayload {
  orderId: string;
  amount: number;
  currency: string;
  paymentMethodId: string;
}

export class PaymentGatewayService {
  private apiKey: string;
  private endpoint: string;

  constructor() {
    this.apiKey = config.STRIPE_SECRET_KEY || 'sk_test_placeholder_key_not_real';
    this.endpoint = config.PAYMENT_GATEWAY_URL || 'https://api.stripe.com/v1';
  }

  async processCharge(payload: ChargePayload) {
    try {
      logger.info('Initiating external charge request', { orderId: payload.orderId, amount: payload.amount });
      // In production calls external gateway API
      if (payload.amount <= 0) {
        throw new Error('Charge amount must be positive');
      }

      // Simulated network call
      return {
        status: 'SUCCESS',
        transactionId: 'txn_' + Date.now(),
        amount: payload.amount,
        currency: payload.currency
      };
    } catch (err: any) {
      logger.error('Payment processing failed', { error: err.message });
      return {
        status: 'FAILED',
        declineCode: 'card_error',
        message: err.message
      };
    }
  }
}
`,
      'src/services/inventory.service.ts': `import { Database } from '../db/connection';
import { logger } from '../utils/logger';

export class InventoryService {
  private db: Database;

  constructor() {
    this.db = Database.getInstance();
  }

  async reserveStock(items: Array<{ sku: string; quantity: number }>) {
    const failedItems: string[] = [];
    const reservationId = 'res_' + Math.random().toString(36).substring(2, 9);

    // Complexity hotspot: nested query inside loop without batching (N+1 query)
    for (const item of items) {
      const stockRes = await this.db.query('SELECT stock_quantity FROM inventory WHERE sku = $1', [item.sku]);
      if (!stockRes.rows[0] || stockRes.rows[0].stock_quantity < item.quantity) {
        failedItems.push(item.sku);
      }
    }

    if (failedItems.length > 0) {
      return { success: false, failedItems };
    }

    // Decrement stock in loop
    for (const item of items) {
      await this.db.query(
        'UPDATE inventory SET stock_quantity = stock_quantity - $1 WHERE sku = $2',
        [item.quantity, item.sku]
      );
    }

    return { success: true, reservationId };
  }
}
`,
      'src/services/order-state-machine.ts': `export type OrderStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'FULFILLED' | 'CANCELLED' | 'REFUNDED';

export class OrderStateMachine {
  private allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
    PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['FULFILLED', 'CANCELLED'],
    FULFILLED: ['REFUNDED'],
    CANCELLED: [],
    REFUNDED: []
  };

  canTransition(current: string, next: string): boolean {
    const allowed = this.allowedTransitions[current as OrderStatus];
    if (!allowed) return false;
    return allowed.includes(next as OrderStatus);
  }
}
`,
      'src/middleware/auth.middleware.ts': `import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';

// Security finding: hardcoded fallback secret key
const JWT_SECRET = config.JWT_SECRET || 'super_secret_jwt_dev_key_do_not_use_in_prod';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    (req as any).user = decoded;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}
`,
      'src/middleware/validation.middleware.ts': `import { Request, Response, NextFunction } from 'express';

export function validateOrderPayload(req: Request, res: Response, next: NextFunction) {
  const { items, customerId } = req.body;
  if (!customerId || typeof customerId !== 'string') {
    return res.status(400).json({ error: 'customerId is required' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items array cannot be empty' });
  }

  for (const item of items) {
    if (!item.sku || typeof item.quantity !== 'number' || item.quantity <= 0) {
      return res.status(400).json({ error: 'Invalid item attributes in request payload' });
    }
  }

  next();
}
`,
      'src/db/connection.ts': `export class Database {
  private static instance: Database;
  private connected: boolean = false;

  private constructor() {
    this.connected = true;
  }

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  async query(text: string, params?: any[]): Promise<{ rows: any[] }> {
    // Simulated database query runner
    return {
      rows: [
        {
          id: params?.[0] || 'mock_1',
          status: 'PENDING_PAYMENT',
          total_amount: 149.99,
          stock_quantity: 45
        }
      ]
    };
  }

  // Unused method identified by static analysis
  async dropDatabaseDirectly() {
    return this.query('DROP SCHEMA public CASCADE');
  }
}
`,
      'src/config/env.ts': `export const config = {
  PORT: process.env.PORT || 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://user:pass@localhost:5432/carto',
  JWT_SECRET: process.env.JWT_SECRET,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  PAYMENT_GATEWAY_URL: process.env.PAYMENT_GATEWAY_URL
};
`,
      'src/utils/logger.ts': `export const logger = {
  info: (msg: string, meta?: any) => console.log(\`[INFO] \${msg}\`, meta ? JSON.stringify(meta) : ''),
  warn: (msg: string, meta?: any) => console.warn(\`[WARN] \${msg}\`, meta ? JSON.stringify(meta) : ''),
  error: (msg: string, meta?: any) => console.error(\`[ERROR] \${msg}\`, meta ? JSON.stringify(meta) : '')
};
`
    },
    fileTree: [
      {
        path: 'src',
        name: 'src',
        type: 'directory',
        children: [
          { path: 'src/server.ts', name: 'server.ts', type: 'file', language: 'TypeScript', linesCount: 36 },
          {
            path: 'src/routes',
            name: 'routes',
            type: 'directory',
            children: [
              { path: 'src/routes/order.routes.ts', name: 'order.routes.ts', type: 'file', language: 'TypeScript', linesCount: 12 }
            ]
          },
          {
            path: 'src/controllers',
            name: 'controllers',
            type: 'directory',
            children: [
              { path: 'src/controllers/order.controller.ts', name: 'order.controller.ts', type: 'file', language: 'TypeScript', linesCount: 94 }
            ]
          },
          {
            path: 'src/services',
            name: 'services',
            type: 'directory',
            children: [
              { path: 'src/services/order.service.ts', name: 'order.service.ts', type: 'file', language: 'TypeScript', linesCount: 65 },
              { path: 'src/services/payment-gateway.service.ts', name: 'payment-gateway.service.ts', type: 'file', language: 'TypeScript', linesCount: 46 },
              { path: 'src/services/inventory.service.ts', name: 'inventory.service.ts', type: 'file', language: 'TypeScript', linesCount: 40, issueCount: 2 },
              { path: 'src/services/order-state-machine.ts', name: 'order-state-machine.ts', type: 'file', language: 'TypeScript', linesCount: 18 }
            ]
          },
          {
            path: 'src/middleware',
            name: 'middleware',
            type: 'directory',
            children: [
              { path: 'src/middleware/auth.middleware.ts', name: 'auth.middleware.ts', type: 'file', language: 'TypeScript', linesCount: 22, issueCount: 1 },
              { path: 'src/middleware/validation.middleware.ts', name: 'validation.middleware.ts', type: 'file', language: 'TypeScript', linesCount: 24 }
            ]
          },
          {
            path: 'src/db',
            name: 'db',
            type: 'directory',
            children: [
              { path: 'src/db/connection.ts', name: 'connection.ts', type: 'file', language: 'TypeScript', linesCount: 32, issueCount: 1 }
            ]
          },
          {
            path: 'src/config',
            name: 'config',
            type: 'directory',
            children: [
              { path: 'src/config/env.ts', name: 'env.ts', type: 'file', language: 'TypeScript', linesCount: 9 }
            ]
          },
          {
            path: 'src/utils',
            name: 'utils',
            type: 'directory',
            children: [
              { path: 'src/utils/logger.ts', name: 'logger.ts', type: 'file', language: 'TypeScript', linesCount: 6 }
            ]
          }
        ]
      }
    ],
    symbols: [
      {
        id: 'sym_order_ctrl_create',
        name: 'OrderController.createOrder',
        kind: 'method',
        filePath: 'src/controllers/order.controller.ts',
        lineStart: 18,
        lineEnd: 42,
        signature: 'createOrder(req: Request, res: Response, next: NextFunction): Promise<Response | void>',
        docstring: 'Coordinates stock reservation and database insertion for new customer order.',
        complexity: 4,
        fanIn: 1,
        fanOut: 3,
        incomingRefs: ['src/routes/order.routes.ts:8'],
        outgoingCalls: ['InventoryService.reserveStock', 'OrderService.createOrderRecord', 'logger.info']
      },
      {
        id: 'sym_order_ctrl_checkout',
        name: 'OrderController.checkoutOrder',
        kind: 'method',
        filePath: 'src/controllers/order.controller.ts',
        lineStart: 55,
        lineEnd: 82,
        signature: 'checkoutOrder(req: Request, res: Response, next: NextFunction): Promise<Response | void>',
        docstring: 'Processes credit card charge and transitions order state to CONFIRMED.',
        complexity: 5,
        fanIn: 1,
        fanOut: 3,
        incomingRefs: ['src/routes/order.routes.ts:11'],
        outgoingCalls: ['OrderService.findOrder', 'PaymentGatewayService.processCharge', 'OrderService.transitionStatus']
      },
      {
        id: 'sym_order_svc_transition',
        name: 'OrderService.transitionStatus',
        kind: 'method',
        filePath: 'src/services/order.service.ts',
        lineStart: 45,
        lineEnd: 60,
        signature: 'transitionStatus(orderId: string, targetStatus: string): Promise<Order>',
        docstring: 'Validates status transition with state machine and updates order record.',
        complexity: 3,
        fanIn: 2,
        fanOut: 2,
        incomingRefs: ['OrderController.checkoutOrder', 'OrderService.cancelOrder'],
        outgoingCalls: ['OrderStateMachine.canTransition', 'Database.query']
      },
      {
        id: 'sym_inventory_reserve',
        name: 'InventoryService.reserveStock',
        kind: 'method',
        filePath: 'src/services/inventory.service.ts',
        lineStart: 10,
        lineEnd: 38,
        signature: 'reserveStock(items: Array<{ sku: string; quantity: number }>): Promise<ReservationResult>',
        docstring: 'Validates availability and atomically updates stock balances.',
        complexity: 7,
        fanIn: 1,
        fanOut: 1,
        incomingRefs: ['OrderController.createOrder'],
        outgoingCalls: ['Database.query']
      },
      {
        id: 'sym_auth_middleware',
        name: 'authMiddleware',
        kind: 'function',
        filePath: 'src/middleware/auth.middleware.ts',
        lineStart: 7,
        lineEnd: 22,
        signature: 'authMiddleware(req: Request, res: Response, next: NextFunction): void',
        docstring: 'Verifies incoming Bearer JWT token against configured secret.',
        complexity: 3,
        fanIn: 3,
        fanOut: 1,
        incomingRefs: ['src/server.ts:22', 'src/server.ts:23', 'src/server.ts:24'],
        outgoingCalls: ['jwt.verify']
      }
    ],
    graph: {
      nodes: [
        { id: 'node_app', label: 'CartoCommerce App', entityType: 'application', explanation: 'Main Express HTTP Server & Gateway', loc: 36, dependenciesCount: 7, dependentsCount: 0 },
        { id: 'node_routes', label: 'Order Routes', entityType: 'package', filePath: 'src/routes/order.routes.ts', explanation: 'REST routing endpoints for orders', loc: 12, dependenciesCount: 2, dependentsCount: 1 },
        { id: 'node_order_ctrl', label: 'OrderController', entityType: 'class', filePath: 'src/controllers/order.controller.ts', explanation: 'HTTP request handling and orchestration', loc: 94, complexity: 6, dependenciesCount: 4, dependentsCount: 1 },
        { id: 'node_order_svc', label: 'OrderService', entityType: 'service', filePath: 'src/services/order.service.ts', explanation: 'Domain order lifecycle logic and queries', loc: 65, complexity: 5, dependenciesCount: 2, dependentsCount: 1 },
        { id: 'node_payment_svc', label: 'PaymentGatewayService', entityType: 'service', filePath: 'src/services/payment-gateway.service.ts', explanation: 'External payment processor integration', loc: 46, complexity: 4, dependenciesCount: 2, dependentsCount: 1 },
        { id: 'node_inventory_svc', label: 'InventoryService', entityType: 'service', filePath: 'src/services/inventory.service.ts', explanation: 'Stock allocation and reservation', loc: 40, complexity: 7, issueCount: 2, dependenciesCount: 1, dependentsCount: 1 },
        { id: 'node_state_machine', label: 'OrderStateMachine', entityType: 'class', filePath: 'src/services/order-state-machine.ts', explanation: 'Order state transition constraints', loc: 18, complexity: 2, dependenciesCount: 0, dependentsCount: 1 },
        { id: 'node_auth_mw', label: 'Auth Middleware', entityType: 'file', filePath: 'src/middleware/auth.middleware.ts', explanation: 'JWT validation and claims injection', loc: 22, complexity: 3, issueCount: 1, dependenciesCount: 1, dependentsCount: 1 },
        { id: 'node_db', label: 'Database Client', entityType: 'package', filePath: 'src/db/connection.ts', explanation: 'PostgreSQL connection pool singleton', loc: 32, dependenciesCount: 0, dependentsCount: 3 }
      ],
      edges: [
        { id: 'e1', source: 'node_app', target: 'node_routes', relationType: 'imports', label: 'mounts', confidence: 'verified' },
        { id: 'e2', source: 'node_app', target: 'node_auth_mw', relationType: 'imports', label: 'applies', confidence: 'verified' },
        { id: 'e3', source: 'node_routes', target: 'node_order_ctrl', relationType: 'calls', label: 'delegates', confidence: 'verified' },
        { id: 'e4', source: 'node_order_ctrl', target: 'node_order_svc', relationType: 'calls', label: 'invokes', confidence: 'verified' },
        { id: 'e5', source: 'node_order_ctrl', target: 'node_payment_svc', relationType: 'calls', label: 'charges', confidence: 'verified' },
        { id: 'e6', source: 'node_order_ctrl', target: 'node_inventory_svc', relationType: 'calls', label: 'reserves', confidence: 'verified' },
        { id: 'e7', source: 'node_order_svc', target: 'node_state_machine', relationType: 'calls', label: 'validates state', confidence: 'verified' },
        { id: 'e8', source: 'node_order_svc', target: 'node_db', relationType: 'calls', label: 'persists', confidence: 'verified' },
        { id: 'e9', source: 'node_inventory_svc', target: 'node_db', relationType: 'calls', label: 'updates stock', confidence: 'verified' }
      ],
      circularDependencies: [],
      bottlenecks: [
        { id: 'node_db', name: 'Database Client', fanIn: 3, fanOut: 0, score: 9.2 },
        { id: 'node_order_ctrl', name: 'OrderController', fanIn: 1, fanOut: 4, score: 7.8 }
      ]
    },
    dataFlowRoutes: [
      {
        id: 'df_create_order',
        title: 'Order Creation Flow',
        endpoint: '/api/orders',
        method: 'POST',
        trigger: 'Client POST request with items and customerId',
        description: 'End-to-end data pipeline from HTTP payload validation to stock reservation and database insertion.',
        confidence: 'verified',
        steps: [
          {
            id: 'df_s1',
            order: 1,
            layer: 'entry',
            title: 'HTTP Request Ingress',
            filePath: 'src/server.ts',
            line: 22,
            codeSnippet: "app.use('/api/orders', authMiddleware, orderRouter);",
            description: 'Express parses JSON body and forwards to route handler.'
          },
          {
            id: 'df_s2',
            order: 2,
            layer: 'middleware',
            title: 'Authentication & Payload Validation',
            filePath: 'src/middleware/validation.middleware.ts',
            line: 4,
            codeSnippet: 'export function validateOrderPayload(req, res, next) { ... }',
            description: 'Verifies customerId and checks that items array contains valid SKUs and quantities.'
          },
          {
            id: 'df_s3',
            order: 3,
            layer: 'controller',
            title: 'OrderController Orchestration',
            filePath: 'src/controllers/order.controller.ts',
            line: 23,
            codeSnippet: 'const reservation = await this.inventoryService.reserveStock(items);',
            description: 'Initiates stock reservation before writing order record.'
          },
          {
            id: 'df_s4',
            order: 4,
            layer: 'service',
            title: 'Inventory Stock Verification',
            filePath: 'src/services/inventory.service.ts',
            line: 14,
            codeSnippet: 'SELECT stock_quantity FROM inventory WHERE sku = $1',
            description: 'Queries available balance for each SKU to prevent overselling.'
          },
          {
            id: 'df_s5',
            order: 5,
            layer: 'storage',
            title: 'Order Record Insertion',
            filePath: 'src/services/order.service.ts',
            line: 32,
            codeSnippet: 'INSERT INTO orders (id, customer_id, total_amount, status) VALUES (...)',
            description: 'Persists newly created order with PENDING_PAYMENT status.'
          },
          {
            id: 'df_s6',
            order: 6,
            layer: 'output',
            title: 'HTTP 201 Response',
            filePath: 'src/controllers/order.controller.ts',
            line: 37,
            codeSnippet: 'return res.status(201).json({ success: true, order });',
            description: 'Returns created order object with generated orderId.'
          }
        ]
      },
      {
        id: 'df_checkout_order',
        title: 'Order Checkout & Payment Flow',
        endpoint: '/api/orders/:id/checkout',
        method: 'POST',
        trigger: 'Customer clicks Pay Now with card token',
        description: 'Charges payment gateway and executes state transition to CONFIRMED.',
        confidence: 'verified',
        steps: [
          {
            id: 'df_co_1',
            order: 1,
            layer: 'entry',
            title: 'Checkout Ingress',
            filePath: 'src/routes/order.routes.ts',
            line: 11,
            codeSnippet: "orderRouter.post('/:id/checkout', ... controller.checkoutOrder)",
            description: 'Matches order id from URL parameter.'
          },
          {
            id: 'df_co_2',
            order: 2,
            layer: 'service',
            title: 'Payment Gateway Integration',
            filePath: 'src/services/payment-gateway.service.ts',
            line: 25,
            codeSnippet: 'await this.paymentService.processCharge({ orderId, amount })',
            description: 'Dispatches charge request to external processor API.'
          },
          {
            id: 'df_co_3',
            order: 3,
            layer: 'service',
            title: 'State Machine Validation',
            filePath: 'src/services/order-state-machine.ts',
            line: 14,
            codeSnippet: 'this.stateMachine.canTransition(order.status, "CONFIRMED")',
            description: 'Asserts that transition from PENDING_PAYMENT to CONFIRMED is valid.'
          },
          {
            id: 'df_co_4',
            order: 4,
            layer: 'storage',
            title: 'Status Update in Postgres',
            filePath: 'src/services/order.service.ts',
            line: 55,
            codeSnippet: "UPDATE orders SET status = 'CONFIRMED' WHERE id = $2",
            description: 'Updates database status with timestamp.'
          }
        ]
      }
    ],
    qualityFindings: [
      {
        id: 'qf_n_plus_one',
        type: 'performance_bottleneck',
        title: 'N+1 Query Pattern in Stock Reservation',
        severity: 'high',
        confidence: 94,
        filePath: 'src/services/inventory.service.ts',
        lineStart: 13,
        lineEnd: 18,
        codeSnippet: `for (const item of items) {
  const stockRes = await this.db.query('SELECT stock_quantity FROM inventory WHERE sku = $1', [item.sku]);
}`,
        explanation: 'Individual SQL query dispatched inside iteration loop instead of a batched WHERE sku IN (...) query, causing quadratic roundtrip latency under high cart sizes.',
        recommendation: 'Replace per-item query loop with single batch query: SELECT sku, stock_quantity FROM inventory WHERE sku = ANY($1::text[]).'
      },
      {
        id: 'qf_unused_method',
        type: 'unused_code',
        title: 'Dead Method `dropDatabaseDirectly` Detected',
        severity: 'medium',
        confidence: 98,
        filePath: 'src/db/connection.ts',
        lineStart: 28,
        lineEnd: 31,
        codeSnippet: `async dropDatabaseDirectly() {
  return this.query('DROP SCHEMA public CASCADE');
}`,
        explanation: 'Method has 0 incoming references across the repository, but carries high destructive risk.',
        recommendation: 'Remove this dangerous, unreferenced method immediately to prevent accidental invocation.'
      },
      {
        id: 'qf_duplicate_logic',
        type: 'duplicate_logic',
        title: 'Duplicate UUID / Token Generation Logic',
        severity: 'low',
        confidence: 85,
        filePath: 'src/services/order.service.ts',
        lineStart: 22,
        lineEnd: 23,
        codeSnippet: "'ord_' + Math.random().toString(36).substring(2, 9);",
        similarityPct: 88,
        explanation: 'Repeated pseudo-random identifier generator pattern also found in InventoryService (res_...) without cryptographically secure entropy.',
        recommendation: 'Centralize ID generation using crypto.randomUUID() or a dedicated nanoid utility module.',
        relatedLocations: [
          { filePath: 'src/services/inventory.service.ts', lineStart: 11, lineEnd: 11 }
        ]
      },
      {
        id: 'qf_complexity_ctrl',
        type: 'complexity_hotspot',
        title: 'High Branching Complexity in Checkout Flow',
        severity: 'medium',
        confidence: 90,
        filePath: 'src/controllers/order.controller.ts',
        lineStart: 55,
        lineEnd: 82,
        cyclomaticScore: 9,
        codeSnippet: 'if (!order) ... if (paymentResult.status === "SUCCESS") ... else ... catch (err)',
        explanation: 'Method mixes parameter validation, database queries, external payment branching, and error response formatting in one handler.',
        recommendation: 'Extract payment processing logic into an Application Service orchestrator and keep controller thin.'
      }
    ],
    securityFindings: [
      {
        id: 'sec_jwt_secret',
        category: 'secrets',
        title: 'Hardcoded Fallback JWT Secret in Production Path',
        severity: 'critical',
        confidence: 96,
        filePath: 'src/middleware/auth.middleware.ts',
        lineStart: 5,
        lineEnd: 6,
        maskedSnippet: "const JWT_SECRET = config.JWT_SECRET || 'super_secret_jwt_dev_key_********';",
        whyProblem: 'If JWT_SECRET environment variable is unset, authentication silently falls back to a publicly known constant string, allowing anyone to forge administrative access tokens.',
        remediation: 'Crash the server on startup if process.env.JWT_SECRET is missing: throw new Error("JWT_SECRET must be defined in production");',
        cweId: 'CWE-798',
        ruleId: 'SEC-HARDCODED-SECRET-01'
      },
      {
        id: 'sec_card_error_leak',
        category: 'injection',
        title: 'Sensitive Error Message Leakage to Client',
        severity: 'medium',
        confidence: 85,
        filePath: 'src/controllers/order.controller.ts',
        lineStart: 76,
        lineEnd: 78,
        maskedSnippet: 'return res.status(402).json({ error: "Payment declined", reason: paymentResult.declineCode });',
        whyProblem: 'Exposing upstream gateway internal error structures can allow attackers to probe card verification edge conditions.',
        remediation: 'Sanitize error responses with a standardized generic customer-facing message and log detailed decline codes internally.',
        cweId: 'CWE-209',
        ruleId: 'SEC-INFO-DISCLOSURE-03'
      }
    ],
    documentation: [
      {
        id: 'doc_overview',
        title: 'Architecture Blueprint',
        badge: 'Core Design',
        content: `### CartoCommerce Architecture Overview

CartoCommerce is designed around a layered Clean Architecture pattern separating transport (Express), controllers, domain services, state machines, and data access.

\`\`\`
[ HTTP Clients ] ──> [ Express Router & JWT Middleware ]
                             │
                             ▼
                    [ OrderController ]
                     /       │       \\
                    /        │        \\
      [ InventoryService ]   │     [ PaymentGatewayService ]
            │                │                 │
            ▼                ▼                 ▼
     [ Postgres DB ]  [ OrderService ]    [ External Gateway ]
                             │
                             ▼
                   [ OrderStateMachine ]
\`\`\`

#### Key Responsibilities
1. **Express Router Layer**: Handles routing, CORS, and JWT authentication.
2. **OrderController**: Coordinates the multi-step checkout workflow.
3. **OrderStateMachine**: Enforces valid state transitions (e.g. preventing cancellation after fulfillment).
4. **InventoryService**: Manages inventory stock allocation and prevents overselling.
`
      },
      {
        id: 'doc_lifecycle',
        title: 'Runtime Lifecycle & State Transitions',
        badge: 'State Machine',
        content: `### Order Lifecycle States

Orders progress through an immutable state machine defined in \`src/services/order-state-machine.ts\`:

- **PENDING_PAYMENT**: Initial order record created after stock reservation.
- **CONFIRMED**: Payment successfully authorized by external payment gateway.
- **FULFILLED**: Warehouse dispatch and tracking assigned.
- **CANCELLED**: Aborted before fulfillment; triggers stock release.
- **REFUNDED**: Post-fulfillment payment rollback.

#### State Transition Table

| Current State | Allowed Next States | Trigger Action |
|---------------|---------------------|----------------|
| \`PENDING_PAYMENT\` | \`CONFIRMED\`, \`CANCELLED\` | Checkout submission or Cart timeout |
| \`CONFIRMED\` | \`FULFILLED\`, \`CANCELLED\` | Dispatch scan or Admin cancellation |
| \`FULFILLED\` | \`REFUNDED\` | Return authorization |
`
      },
      {
        id: 'doc_apis',
        title: 'REST API Contracts',
        badge: 'Endpoints',
        content: `### API Specifications

#### \`POST /api/orders\`
Creates a new order and reserves stock.
- **Headers**: \`Authorization: Bearer <jwt>\`
- **Request Body**:
\`\`\`json
{
  "customerId": "cust_9823",
  "items": [{ "sku": "WIDGET-01", "quantity": 2, "unitPrice": 49.99 }],
  "shippingAddress": "123 Market St, San Francisco, CA"
}
\`\`\`
- **Response**: \`201 Created\` with order ID and reservation token.

#### \`POST /api/orders/:id/checkout\`
Charges payment method and confirms order.
- **Request Body**: \`{ "paymentMethodId": "pm_card_visa", "currency": "USD" }\`
- **Response**: \`200 OK\` with transaction ID.
`
      }
    ]
  },

  'fastflow': {
    project: {
      id: 'fastflow',
      name: 'FastFlow Cloud API',
      description: 'Asynchronous event-driven task orchestration service with FastAPI, Redis task queue, and PostgreSQL state management.',
      source: 'demo',
      repoUrl: 'https://github.com/fastflow/fastflow-core',
      branch: 'main',
      createdAt: '2026-08-20T12:00:00Z',
      lastAnalyzed: '2026-10-09T07:10:00Z',
      status: 'ready',
      isDemo: true,
      stats: {
        totalFiles: 22,
        totalLines: 2840,
        totalSymbols: 118,
        totalDependencies: 64,
        totalIssues: 7,
        maintainabilityIndex: 82,
        avgComplexity: 3.9,
        languages: [
          { name: 'Python', percentage: 85, filesCount: 18, color: '#3572A5' },
          { name: 'SQL', percentage: 10, filesCount: 2, color: '#e38c00' },
          { name: 'Docker', percentage: 5, filesCount: 2, color: '#384d54' }
        ],
        severityBreakdown: {
          critical: 0,
          high: 2,
          medium: 3,
          low: 2
        }
      }
    },
    files: {
      'main.py': `from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from routers import tasks, workflows, webhooks
from core.database import get_db, init_db
from core.redis import get_redis_client

app = FastAPI(
    title="FastFlow Core Engine",
    description="High-throughput workflow pipeline orchestrator",
    version="1.8.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    await init_db()

@app.get("/health")
def health_check():
    return {"status": "operational", "queue": "active"}

app.include_router(tasks.router, prefix="/api/v1/tasks", tags=["Tasks"])
app.include_router(workflows.router, prefix="/api/v1/workflows", tags=["Workflows"])
app.include_router(webhooks.router, prefix="/api/v1/webhooks", tags=["Webhooks"])
`,
      'routers/tasks.py': `from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional
from services.task_scheduler import TaskScheduler
from services.worker_pool import WorkerPool

router = APIRouter()

class TaskCreateRequest(BaseModel):
    task_name: str
    payload: dict
    priority: int = 5
    timeout_seconds: Optional[int] = 300

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_task(req: TaskCreateRequest, scheduler: TaskScheduler = Depends()):
    task_id = await scheduler.enqueue_task(
        name=req.task_name,
        payload=req.payload,
        priority=req.priority
    )
    return {"task_id": task_id, "status": "QUEUED"}

@router.get("/{task_id}")
async def get_task_status(task_id: str, scheduler: TaskScheduler = Depends()):
    task = await scheduler.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task
`,
      'services/task_scheduler.py': `import uuid
import json
from core.redis import RedisManager
from core.database import TaskModel

class TaskScheduler:
    def __init__(self):
        self.redis = RedisManager.get_instance()

    async def enqueue_task(self, name: str, payload: dict, priority: int = 5) -> str:
        task_id = f"task_{uuid.uuid4().hex[:12]}"
        task_meta = {
            "id": task_id,
            "name": name,
            "payload": payload,
            "priority": priority,
            "status": "QUEUED"
        }
        
        # Push to priority sorted set
        await self.redis.zadd("fastflow:queue", {json.dumps(task_meta): priority})
        return task_id

    async def get_task(self, task_id: str) -> dict:
        data = await self.redis.hget("fastflow:tasks", task_id)
        if not data:
            return None
        return json.loads(data)
`,
      'services/worker_pool.py': `import asyncio
import logging
from services.task_scheduler import TaskScheduler

logger = logging.getLogger("fastflow.worker")

class WorkerPool:
    def __init__(self, concurrency: int = 8):
        self.concurrency = concurrency
        self.is_running = False

    async def start(self):
        self.is_running = True
        logger.info(f"Worker pool started with {self.concurrency} concurrent workers")
        while self.is_running:
            # Poll tasks from queue
            await asyncio.sleep(1)
`
    },
    fileTree: [
      {
        path: 'root',
        name: 'fastflow',
        type: 'directory',
        children: [
          { path: 'main.py', name: 'main.py', type: 'file', language: 'Python', linesCount: 32 },
          {
            path: 'routers',
            name: 'routers',
            type: 'directory',
            children: [
              { path: 'routers/tasks.py', name: 'tasks.py', type: 'file', language: 'Python', linesCount: 30 }
            ]
          },
          {
            path: 'services',
            name: 'services',
            type: 'directory',
            children: [
              { path: 'services/task_scheduler.py', name: 'task_scheduler.py', type: 'file', language: 'Python', linesCount: 35 },
              { path: 'services/worker_pool.py', name: 'worker_pool.py', type: 'file', language: 'Python', linesCount: 20 }
            ]
          }
        ]
      }
    ],
    symbols: [
      {
        id: 'sym_create_task',
        name: 'create_task',
        kind: 'endpoint',
        filePath: 'routers/tasks.py',
        lineStart: 15,
        lineEnd: 24,
        signature: 'async def create_task(req: TaskCreateRequest, scheduler: TaskScheduler): dict',
        docstring: 'Accepts new task payload and pushes to priority queue.',
        complexity: 2,
        fanIn: 1,
        fanOut: 2,
        incomingRefs: ['main.py:28'],
        outgoingCalls: ['TaskScheduler.enqueue_task']
      }
    ],
    graph: {
      nodes: [
        { id: 'node_ff_app', label: 'FastAPI Gateway', entityType: 'application', explanation: 'Main ASGI server', loc: 32, dependenciesCount: 3, dependentsCount: 0 },
        { id: 'node_ff_tasks', label: 'Task Router', entityType: 'package', filePath: 'routers/tasks.py', explanation: 'Task enqueue and polling endpoints', loc: 30, dependenciesCount: 2, dependentsCount: 1 },
        { id: 'node_ff_scheduler', label: 'TaskScheduler', entityType: 'service', filePath: 'services/task_scheduler.py', explanation: 'Redis priority queue management', loc: 35, dependenciesCount: 1, dependentsCount: 2 },
        { id: 'node_ff_worker', label: 'WorkerPool', entityType: 'service', filePath: 'services/worker_pool.py', explanation: 'Async task consumers', loc: 20, dependenciesCount: 1, dependentsCount: 0 }
      ],
      edges: [
        { id: 'ff_e1', source: 'node_ff_app', target: 'node_ff_tasks', relationType: 'imports', confidence: 'verified' },
        { id: 'ff_e2', source: 'node_ff_tasks', target: 'node_ff_scheduler', relationType: 'calls', confidence: 'verified' },
        { id: 'ff_e3', source: 'node_ff_worker', target: 'node_ff_scheduler', relationType: 'calls', confidence: 'verified' }
      ],
      circularDependencies: [],
      bottlenecks: [
        { id: 'node_ff_scheduler', name: 'TaskScheduler', fanIn: 2, fanOut: 1, score: 7.5 }
      ]
    },
    dataFlowRoutes: [
      {
        id: 'df_enqueue',
        title: 'Task Enqueue Pipeline',
        endpoint: '/api/v1/tasks',
        method: 'POST',
        trigger: 'Client enqueues asynchronous compute task',
        description: 'Validates task priority and writes to Redis sorted set.',
        confidence: 'verified',
        steps: [
          {
            id: 'df_ff_1',
            order: 1,
            layer: 'entry',
            title: 'HTTP POST Request',
            filePath: 'routers/tasks.py',
            line: 15,
            codeSnippet: '@router.post("/") async def create_task(...)',
            description: 'FastAPI parses TaskCreateRequest with Pydantic.'
          },
          {
            id: 'df_ff_2',
            order: 2,
            layer: 'service',
            title: 'Priority Queue Insertion',
            filePath: 'services/task_scheduler.py',
            line: 22,
            codeSnippet: 'await self.redis.zadd("fastflow:queue", {json.dumps(task_meta): priority})',
            description: 'Places task in Redis sorted set according to numeric priority.'
          }
        ]
      }
    ],
    qualityFindings: [
      {
        id: 'qf_ff_cors',
        type: 'performance_bottleneck',
        title: 'Blocking asyncio.sleep inside busy-polling loop',
        severity: 'medium',
        confidence: 88,
        filePath: 'services/worker_pool.py',
        lineStart: 15,
        lineEnd: 17,
        codeSnippet: 'while self.is_running:\n    await asyncio.sleep(1)',
        explanation: 'Worker loop uses simple fixed-interval polling instead of Redis BRPOP / BLPOP blocking primitive, wasting event loop cycles.',
        recommendation: 'Use Redis blocking pop (BRPOPLPUSH) for immediate response and zero CPU polling overhead.'
      }
    ],
    securityFindings: [
      {
        id: 'sec_ff_cors',
        category: 'network',
        title: 'Permissive Wildcard CORS Configuration',
        severity: 'high',
        confidence: 95,
        filePath: 'main.py',
        lineStart: 16,
        lineEnd: 21,
        maskedSnippet: 'CORSMiddleware, allow_origins=["*"], allow_credentials=True',
        whyProblem: 'Combining allow_origins=["*"] with allow_credentials=True violates modern browser CORS specifications and exposes authenticated APIs to CSRF exploits.',
        remediation: 'Specify explicit whitelist origins (e.g. allow_origins=["https://app.fastflow.io"]) when allow_credentials is True.',
        cweId: 'CWE-942',
        ruleId: 'SEC-PERMISSIVE-CORS'
      }
    ],
    documentation: [
      {
        id: 'doc_ff_overview',
        title: 'FastFlow Design & Architecture',
        badge: 'Architecture',
        content: `### FastFlow Core Architecture

FastFlow implements an asynchronous task execution engine built on top of FastAPI and Redis.

\`\`\`
[ Client ] ──> [ FastAPI Router ] ──> [ TaskScheduler ]
                                            │
                                            ▼
                                     [ Redis Queue ]
                                            │
                                            ▼
                                    [ Worker Pool ]
\`\`\`
`
      }
    ]
  }
};
