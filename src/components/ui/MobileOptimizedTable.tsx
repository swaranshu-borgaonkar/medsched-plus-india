import React, { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { Card, CardContent } from './Card';
import { Badge } from './Badge';
import { Button } from './Button';
import { ChevronDown, ChevronUp, MoreVertical } from 'lucide-react';

interface Column {
  key: string;
  title: string;
  render?: (value: any, record: any) => React.ReactNode;
  width?: string;
  mobileHidden?: boolean;
  sortable?: boolean;
}

interface MobileOptimizedTableProps {
  columns: Column[];
  data: any[];
  loading?: boolean;
  emptyText?: string;
  onRowClick?: (record: any) => void;
  rowKey?: string;
  className?: string;
  pagination?: {
    current: number;
    pageSize: number;
    total: number;
    onChange: (page: number) => void;
  };
}

const MobileOptimizedTable: React.FC<MobileOptimizedTableProps> = ({
  columns,
  data,
  loading = false,
  emptyText = 'No data available',
  onRowClick,
  rowKey = 'id',
  className = '',
  pagination
}) => {
  const { actualTheme } = useTheme();
  const { isMobile } = useResponsive();
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const handleSort = (columnKey: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === columnKey && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key: columnKey, direction });
  };

  const sortedData = React.useMemo(() => {
    if (!sortConfig) return data;
    
    return [...data].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortConfig]);

  const toggleRowExpansion = (recordKey: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(recordKey)) {
      newExpanded.delete(recordKey);
    } else {
      newExpanded.add(recordKey);
    }
    setExpandedRows(newExpanded);
  };

  // Mobile Card View
  const MobileCardView = () => {
    const visibleColumns = columns.filter(col => !col.mobileHidden);
    const primaryColumn = visibleColumns[0];
    const secondaryColumns = visibleColumns.slice(1, 3); // Show max 2 additional columns
    const hiddenColumns = columns.filter(col => col.mobileHidden);

    return (
      <div className="space-y-3">
        {sortedData.map((record) => {
          const recordKey = record[rowKey];
          const isExpanded = expandedRows.has(recordKey);
          const hasHiddenData = hiddenColumns.length > 0;

          return (
            <Card
              key={recordKey}
              className={`transition-all duration-200 ${
                onRowClick ? 'cursor-pointer hover:shadow-md' : ''
              } ${actualTheme === 'dark' ? 'bg-gray-800 hover:bg-gray-750' : 'bg-white hover:bg-gray-50'}`}
              onClick={() => onRowClick?.(record)}
            >
              <CardContent className="p-4">
                {/* Primary Content */}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    {/* Primary Column */}
                    <div className="mb-2">
                      <h3 className={`font-medium truncate ${
                        actualTheme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}>
                        {primaryColumn.render 
                          ? primaryColumn.render(record[primaryColumn.key], record)
                          : record[primaryColumn.key]
                        }
                      </h3>
                    </div>

                    {/* Secondary Columns */}
                    <div className="space-y-1">
                      {secondaryColumns.map((column) => (
                        <div key={column.key} className="flex items-center justify-between">
                          <span className={`text-sm font-medium ${
                            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            {column.title}:
                          </span>
                          <span className={`text-sm ${
                            actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            {column.render 
                              ? column.render(record[column.key], record)
                              : record[column.key]
                            }
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 ml-3">
                    {hasHiddenData && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRowExpansion(recordKey);
                        }}
                        className={`p-1 rounded-lg transition-colors ${
                          actualTheme === 'dark' 
                            ? 'hover:bg-gray-700 text-gray-400' 
                            : 'hover:bg-gray-100 text-gray-500'
                        }`}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}
                    <button
                      onClick={(e) => e.stopPropagation()}
                      className={`p-1 rounded-lg transition-colors ${
                        actualTheme === 'dark' 
                          ? 'hover:bg-gray-700 text-gray-400' 
                          : 'hover:bg-gray-100 text-gray-500'
                      }`}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && hiddenColumns.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="grid grid-cols-1 gap-2">
                      {hiddenColumns.map((column) => (
                        <div key={column.key} className="flex justify-between items-center">
                          <span className={`text-sm font-medium ${
                            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            {column.title}:
                          </span>
                          <span className={`text-sm ${
                            actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            {column.render 
                              ? column.render(record[column.key], record)
                              : record[column.key]
                            }
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  // Desktop Table View
  const DesktopTableView = () => (
    <div className={`overflow-hidden rounded-lg border ${
      actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
    }`}>
      <table className={`w-full ${
        actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
      }`}>
        <thead className={`${
          actualTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
        }`}>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                  actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                } ${column.width ? `w-${column.width}` : ''} ${
                  column.sortable ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800' : ''
                }`}
                onClick={() => column.sortable && handleSort(column.key)}
              >
                <div className="flex items-center space-x-1">
                  <span>{column.title}</span>
                  {column.sortable && sortConfig?.key === column.key && (
                    <span className="ml-2">
                      {sortConfig.direction === 'asc' ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={`divide-y ${
          actualTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
        }`}>
          {sortedData.map((record) => (
            <tr
              key={record[rowKey]}
              className={`transition-colors ${
                onRowClick 
                  ? `cursor-pointer ${
                      actualTheme === 'dark' 
                        ? 'hover:bg-gray-750' 
                        : 'hover:bg-gray-50'
                    }`
                  : ''
              }`}
              onClick={() => onRowClick?.(record)}
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-6 py-4 whitespace-nowrap text-sm ${
                    actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'
                  }`}
                >
                  {column.render 
                    ? column.render(record[column.key], record)
                    : record[column.key]
                  }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, index) => (
          <div
            key={index}
            className={`animate-pulse rounded-lg p-4 ${
              actualTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'
            }`}
          >
            <div className={`h-4 w-1/4 mb-2 rounded ${
              actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-300'
            }`} />
            <div className={`h-3 w-1/2 rounded ${
              actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-300'
            }`} />
          </div>
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <Card className={actualTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}>
        <CardContent className="p-12 text-center">
          <div className={`text-gray-500 ${actualTheme === 'dark' ? 'text-gray-400' : ''}`}>
            {emptyText}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={className}>
      {isMobile ? <MobileCardView /> : <DesktopTableView />}
      
      {/* Pagination */}
      {pagination && (
        <div className="flex items-center justify-between mt-6">
          <div className={`text-sm ${
            actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
          }`}>
            Showing {Math.min(pagination.current * pagination.pageSize - pagination.pageSize + 1, pagination.total)} to{' '}
            {Math.min(pagination.current * pagination.pageSize, pagination.total)} of{' '}
            {pagination.total} results
          </div>
          <div className="flex space-x-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.current === 1}
              onClick={() => pagination.onChange(pagination.current - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.current * pagination.pageSize >= pagination.total}
              onClick={() => pagination.onChange(pagination.current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobileOptimizedTable;