import fg from 'fast-glob';
import matter from 'gray-matter';
import fs from 'fs/promises';
import path from 'path';

/**
 * Export Manus markdown files to JSON
 * Searches .manus directory for markdown files, parses frontmatter,
 * and exports to data/manus-export.json
 */
async function exportManusToJson() {
  console.log('[Manus Export] Starting export...');

  try {
    // Find all markdown files in .manus directory
    const manusDir = path.join(process.cwd(), '.manus');
    const files = await fg('**/*.md', {
      cwd: manusDir,
      absolute: true,
      ignore: ['**/templates/**', '**/db/**'], // Ignore templates and db directories
    });

    console.log(`[Manus Export] Found ${files.length} markdown files`);

    const exportData = {
      exportDate: new Date().toISOString(),
      staffs: [],
      dailyReports: [],
    };

    for (const file of files) {
      try {
        const content = await fs.readFile(file, 'utf-8');
        const { data, content: markdownContent } = matter(content);

        // Determine file type based on frontmatter type field
        // Frontmatter 'type' field takes precedence for consistent behavior
        const filename = path.basename(file);
        
        if (data.type === 'staff') {
          exportData.staffs.push({
            ...data,
            _source: path.relative(manusDir, file),
          });
        } else if (data.type === 'daily_report' || data.type === 'dailyReport') {
          exportData.dailyReports.push({
            ...data,
            _source: path.relative(manusDir, file),
          });
        } else {
          // Fallback: if no type in frontmatter, use filename pattern
          if (filename.includes('staff')) {
            exportData.staffs.push({
              ...data,
              _source: path.relative(manusDir, file),
            });
          } else if (filename.includes('report')) {
            exportData.dailyReports.push({
              ...data,
              _source: path.relative(manusDir, file),
            });
          } else {
            console.log(`[Manus Export] Skipping file without type or recognizable filename: ${filename}`);
          }
        }
      } catch (error) {
        console.error(`[Manus Export] Error processing ${file}:`, error.message);
      }
    }

    // Ensure data directory exists
    const dataDir = path.join(process.cwd(), 'data');
    await fs.mkdir(dataDir, { recursive: true });

    // Write export file
    const outputPath = path.join(dataDir, 'manus-export.json');
    await fs.writeFile(outputPath, JSON.stringify(exportData, null, 2), 'utf-8');

    console.log(`[Manus Export] ✓ Exported ${exportData.staffs.length} staffs`);
    console.log(`[Manus Export] ✓ Exported ${exportData.dailyReports.length} daily reports`);
    console.log(`[Manus Export] ✓ Output: ${outputPath}`);
  } catch (error) {
    console.error('[Manus Export] Export failed:', error);
    process.exit(1);
  }
}

exportManusToJson();
