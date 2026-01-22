import { getTableColumns, MainSchema } from '@blackjet/database';

import { createDrizzleDto } from '../create-drizzle-dto';

describe('Debug createDrizzleDto', () => {
  it('should debug the table columns structure', () => {
    console.log('\n=== DEBUG: createDrizzleDto ===\n');

    // 1. Check the table schema
    console.log('1. Table schema type:', typeof MainSchema.userMemberships);
    console.log('   Constructor:', MainSchema.userMemberships?.constructor?.name);

    // 2. Get columns
    const columns = getTableColumns(MainSchema.userMemberships);
    console.log('\n2. Columns from getTableColumns:', Object.keys(columns));

    // 3. Inspect first column structure
    const firstKey = Object.keys(columns)[0];
    if (firstKey) {
      const column = columns[firstKey];
      console.log(`\n3. Column "${firstKey}" structure:`);
      console.log('   Type:', typeof column);
      console.log('   Constructor:', column?.constructor?.name);

      // Check column properties
      console.log('\n4. Column properties:');
      const props = Object.getOwnPropertyNames(column);
      props.forEach(prop => {
        console.log(`   - ${prop}:`, column[prop]);
      });

      // Check prototype properties
      console.log('\n5. Prototype properties:');
      const proto = Object.getPrototypeOf(column);
      const protoProps = Object.getOwnPropertyNames(proto);
      protoProps.forEach(prop => {
        if (typeof proto[prop] !== 'function') {
          console.log(`   - ${prop}:`, proto[prop]);
        }
      });
    }

    // 4. Test createDrizzleDto
    console.log('\n6. Testing createDrizzleDto:');
    class TestDto extends createDrizzleDto(MainSchema.userMemberships) {}
    const instance = new TestDto();
    console.log('   Instance:', instance);
    console.log('   Properties:', Object.getOwnPropertyNames(instance));

    // Check if decorators are applied
    const metadata = Reflect.getMetadataKeys(TestDto.prototype);
    console.log('\n7. Metadata keys:', metadata);
  });
});
