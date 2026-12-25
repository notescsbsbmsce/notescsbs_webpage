import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { tools } from './library.mjs';

export function createNotesServer(catalogue) {
  const server=new McpServer({name:'mcpnotescsbs', title:'Notes CSBS', version:'1.3.0',
    websiteUrl:'https://notescsbs.vercel.app/connect',
    description:'Search and read public CSBS course materials and notices.',
    icons:[{src:'https://notescsbs.vercel.app/logo-mark.png',mimeType:'image/png'}]});
  for(const [name,tool] of Object.entries(tools)){
    server.registerTool(name,{description:tool.description,inputSchema:tool.schema,
      annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:true},
      _meta:{securitySchemes:[{type:'noauth'}]}},
      async args=>{
        try{
          const data=await tool.run(tool.schema.parse(args),catalogue);
          return {content:[{type:'text',text:JSON.stringify(data)}],isError:Boolean(data.error)};
        }catch{return {content:[{type:'text',text:'Public catalogue unavailable. Retry later.'}],isError:true}}
      });
  }

  return server;
}
