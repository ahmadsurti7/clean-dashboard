# Design Document

## Overview

This design replaces the complex financial data migration system with a simple, reliable approach using pre-generated JSON datasets. The system will maintain 7 distinct financial profiles as complete JSON files, randomly assign one to each new user, and serve the data directly without complex generation logic.

## Architecture

### Current System Issues
- Complex migration logic causing errors and "data being migrated" messages
- Dynamic data generation creating inconsistent user experiences
- Heavy computational overhead for each new user
- Difficult to debug and maintain migration states

### New Simplified Architecture
```
User Sign-up → Random Dataset Selection → User-Dataset Association → Direct JSON Serving
```

### Key Components
1. **Pre-generated Dataset Files** - Static JSON files containing complete financial data
2. **Dataset Selection Service** - Random selection logic for new users
3. **User-Dataset Mapping** - Persistent association between users and their assigned datasets
4. **Direct Data Serving** - Simple file-based data retrieval

## Components and Interfaces

### 1. Dataset Structure
Each JSON dataset file will contain:
```typescript
interface CompleteFinancialDataset {
  profile: {
    profileType: 'conservative' | 'balanced' | 'aggressive';
    riskTolerance: number; // 1-10
    investmentExperience: 'beginner' | 'intermediate' | 'advanced';
    financialGoals: string[];
    templateName: string;
    description: string;
  };
  data: {
    assets: number;
    liabilities: number;
    monthlySpending: number;
    epfBalance: number;
    creditScore: number;
    investments: number;
    lastUpdated: string;
  };
  transactions: Array<{
    id: string;
    date: string;
    description: string;
    amount: number;
    category: string;
    type: 'income' | 'expense' | 'investment';
  }>;
  metadata: {
    templateKey: string;
    generatedAt: string;
    version: string;
  };
}
```

### 2. Dataset Files Location
```
/data/financial-datasets/
├── young-professional.json
├── conservative-saver.json
├── aggressive-investor.json
├── family-planner.json
├── retirement-focused.json
├── entrepreneur.json
└── minimalist.json
```

### 3. Dataset Selection Service
```typescript
interface DatasetSelectionService {
  getAvailableDatasets(): string[];
  selectRandomDataset(): string;
  loadDataset(filename: string): CompleteFinancialDataset;
  assignDatasetToUser(userId: string, datasetKey: string): Promise<void>;
  getUserDataset(userId: string): Promise<string | null>;
}
```

### 4. User-Dataset Mapping Storage
Store the mapping in Clerk user metadata:
```typescript
interface UserMetadata {
  assignedDataset?: string; // filename of assigned dataset
  datasetAssignedAt?: string; // ISO timestamp
  migrationStatus?: {
    useRandomDataset: true;
    assignedAt: string;
  };
}
```

## Data Models

### Dataset Generation Process (One-time Setup)
1. Use existing `FINANCIAL_TEMPLATES` from `lib/financial-templates.ts`
2. Generate complete datasets for each template including:
   - Profile information
   - Financial data within template ranges
   - 50-100 realistic transactions per dataset
   - Metadata for tracking and debugging

### User Assignment Process
1. Check if user already has an assigned dataset
2. If not, randomly select from available datasets
3. Store assignment in user metadata
4. Return the complete dataset

### Data Serving Process
1. Get user's assigned dataset from metadata
2. Load the corresponding JSON file
3. Return data directly (no generation or migration)
4. Handle fallbacks gracefully

## Error Handling

### Dataset File Issues
- **Missing Dataset File**: Fall back to programmatic generation using existing templates
- **Corrupted Dataset File**: Skip during selection, log error, select alternative
- **No Available Datasets**: Generate basic dataset using existing `generateFinancialDataFromTemplate`

### User Assignment Issues
- **Assignment Storage Failure**: Retry with exponential backoff, fall back to session-based assignment
- **Metadata Corruption**: Clear and reassign new dataset
- **User Not Found**: Return appropriate 404 response

### Runtime Errors
- **File System Access Issues**: Implement retry logic with fallback to in-memory defaults
- **JSON Parsing Errors**: Validate dataset structure, regenerate if needed
- **Performance Issues**: Implement caching layer for frequently accessed datasets

## Testing Strategy

### Unit Tests
1. **Dataset Loading Tests**
   - Verify all dataset files load correctly
   - Validate dataset structure matches interface
   - Test error handling for corrupted files

2. **Selection Logic Tests**
   - Verify random selection distribution
   - Test fallback mechanisms
   - Validate user assignment persistence

3. **Data Serving Tests**
   - Test complete data retrieval flow
   - Verify data consistency across requests
   - Test error scenarios and fallbacks

### Integration Tests
1. **End-to-End User Flow**
   - New user sign-up → dataset assignment → data retrieval
   - Existing user login → consistent data serving
   - User data deletion → proper cleanup

2. **API Endpoint Tests**
   - Test all financial data API endpoints with new system
   - Verify backward compatibility with existing frontend
   - Test error responses and status codes

### Performance Tests
1. **Load Testing**
   - Concurrent user assignments
   - High-frequency data retrieval
   - File system performance under load

2. **Memory Usage**
   - Dataset caching efficiency
   - Memory leaks in long-running processes

## Implementation Phases

### Phase 1: Dataset Generation and Storage
- Generate 7 complete JSON datasets using existing templates
- Create dataset loading and validation utilities
- Implement basic selection logic

### Phase 2: User Assignment Integration
- Modify user sign-up flow to assign datasets
- Update Clerk metadata storage
- Implement user-dataset mapping retrieval

### Phase 3: API Endpoint Updates
- Replace migration logic in financial data APIs
- Update error handling and responses
- Maintain backward compatibility

### Phase 4: Migration and Cleanup
- Migrate existing users to new system (optional)
- Remove old migration code
- Update documentation and monitoring

## Backward Compatibility

### Existing Users
- Users with existing financial data continue using current system
- Gradual migration option available
- No breaking changes to API responses

### Frontend Integration
- Maintain existing API response format
- Same data structure and field names
- Consistent error handling patterns

### Monitoring and Logging
- Track dataset assignment success rates
- Monitor file system performance
- Log selection distribution for analysis