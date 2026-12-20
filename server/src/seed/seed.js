// Optional sample data. Usage:
//   npm run seed            -> replaces all incidents with the samples below
//   npm run seed:destroy    -> deletes all incidents
require('dotenv').config();

const { connectDB, disconnectDB } = require('../config/db');
const Incident = require('../models/Incident');

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000);

const samples = [
  { title: 'API gateway returning 502 errors', description: 'Intermittent 502 Bad Gateway responses from the public API gateway in us-east-1 affecting ~8% of requests.', priority: 'Critical', status: 'In Progress', assignee: 'Priya Sharma', service: 'API Gateway' },
  { title: 'Primary database CPU at 95%', description: 'Production PostgreSQL primary has sustained CPU above 95% for 20 minutes. Read replicas lagging.', priority: 'Critical', status: 'Open', assignee: 'Arjun Mehta', service: 'RDS PostgreSQL' },
  { title: 'S3 bucket publicly readable', description: 'Security scan flagged the marketing-assets bucket as publicly listable. Needs policy review.', priority: 'High', status: 'Resolved', assignee: 'Neha Iyer', service: 'S3' },
  { title: 'Kubernetes node pool autoscaling stuck', description: 'Cluster autoscaler is not adding nodes despite pending pods in the payments namespace.', priority: 'High', status: 'In Progress', assignee: 'Rahul Verma', service: 'EKS' },
  { title: 'SSL certificate expiring in 7 days', description: 'The wildcard certificate for *.cloudresolve.example expires next week. Renewal automation failed.', priority: 'Medium', status: 'Open', assignee: 'Neha Iyer', service: 'Certificate Manager' },
  { title: 'Lambda cold starts increasing latency', description: 'p95 latency of the image-resize function rose from 300ms to 2.1s after the last deployment.', priority: 'Medium', status: 'Open', assignee: 'Unassigned', service: 'Lambda' },
  { title: 'CDN cache hit ratio dropped', description: 'Cache hit ratio dropped from 92% to 61% after header changes. Origin load is increasing.', priority: 'Medium', status: 'Resolved', assignee: 'Priya Sharma', service: 'CloudFront' },
  { title: 'Nightly backup job failed', description: 'The nightly snapshot job for the analytics cluster failed with a permissions error on the backup vault.', priority: 'High', status: 'Open', assignee: 'Arjun Mehta', service: 'Backup' },
  { title: 'Log ingestion delayed by 15 minutes', description: 'Centralised logging pipeline shows a 15-minute delay; Kinesis shard iterator age is growing.', priority: 'Low', status: 'In Progress', assignee: 'Rahul Verma', service: 'Kinesis' },
  { title: 'Unused elastic IPs incurring cost', description: 'Cost report shows 6 unattached elastic IPs in the staging account. Release or attach them.', priority: 'Low', status: 'Open', assignee: 'Unassigned', service: 'EC2' },
  { title: 'Queue backlog in order processing', description: 'SQS order-events queue has 40k messages backlogged; consumers are throttled by downstream API.', priority: 'High', status: 'Resolved', assignee: 'Priya Sharma', service: 'SQS' },
  { title: 'Monitoring dashboard missing metrics', description: 'Grafana dashboard for the auth service shows no data since the Prometheus scrape config change.', priority: 'Low', status: 'Resolved', assignee: 'Neha Iyer', service: 'Monitoring' },
];

async function run() {
  const destroy = process.argv.includes('--destroy');
  try {
    await connectDB();
    await Incident.deleteMany({});
    if (destroy) {
      console.log('All incidents deleted.');
    } else {
      const docs = samples.map((s, i) => {
        const createdAt = hoursAgo((samples.length - i) * 6);
        return {
          ...s,
          createdAt,
          updatedAt: createdAt,
          resolvedAt: s.status === 'Resolved' ? hoursAgo((samples.length - i) * 6 - 3) : null,
        };
      });
      // insertMany with timestamps:false keeps our custom createdAt values
      await Incident.insertMany(docs, { timestamps: false });
      console.log(`Inserted ${docs.length} sample incidents.`);
    }
  } catch (err) {
    console.error(`Seeding failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

run();
