#!/bin/bash

# Database Setup Script for High-Scale Energy Ingestion Engine

echo "🚀 Setting up High-Scale Energy Ingestion Engine Database..."

# Configuration
DB_NAME="${DB_NAME:-energy_ingestion}"
DB_USER="${DB_USER:-postgres}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"

echo ""
echo "Database Configuration:"
echo "  Name: $DB_NAME"
echo "  User: $DB_USER"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo ""

# Check if PostgreSQL is running
if ! pg_isready -h $DB_HOST -p $DB_PORT -U $DB_USER > /dev/null 2>&1; then
  echo "❌ PostgreSQL is not running or not accessible"
  echo "💡 Start PostgreSQL: brew services start postgresql@14"
  exit 1
fi

echo "✅ PostgreSQL is running"

# Create database if it doesn't exist
if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
  echo "ℹ️  Database '$DB_NAME' already exists"
else
  echo "📦 Creating database '$DB_NAME'..."
  createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME
  echo "✅ Database created"
fi

# Enable UUID extension
echo "🔧 Enabling UUID extension..."
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";" > /dev/null 2>&1

echo ""
echo "✅ Database setup complete!"
echo ""
echo "Next steps:"
echo "  1. Copy .env.example to .env: cp .env.example .env"
echo "  2. Update .env with your database credentials"
echo "  3. Start the app: pnpm start:dev"
echo ""
echo "📚 The application will automatically create tables on first run"
echo ""
