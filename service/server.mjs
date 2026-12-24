import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { tools } from './library.mjs';

export function createNotesServer(catalogue) {
  const server=new McpServer({name:'notes-csbs',version:'1.1.0'});
  for(const [name,tool] of Object.entries(tools)){
    server.registerTool(name,{description:tool.description,inputSchema:tool.schema,
      annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:true}},
      async args=>{
        try{
          const data=await tool.run(tool.schema.parse(args),catalogue);
          return {content:[{type:'text',text:JSON.stringify(data)}],isError:Boolean(data.error)};
        }catch{return {content:[{type:'text',text:'Public catalogue unavailable. Retry later.'}],isError:true}}
      });
  }

  return server;
}
