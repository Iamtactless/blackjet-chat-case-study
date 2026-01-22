import { ApiProperty } from '@nestjs/swagger';

/**
 * Standard pagination metadata model
 */
export class PaginationMetaModel {
  @ApiProperty({
    description: 'Total number of items',
    example: 100,
  })
  totalItems!: number;

  @ApiProperty({
    description: 'Number of items in the current page',
    example: 10,
  })
  itemCount!: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 10,
  })
  itemsPerPage!: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 10,
  })
  totalPages!: number;

  @ApiProperty({
    description: 'Current page number (1-based)',
    example: 1,
  })
  currentPage!: number;
}
