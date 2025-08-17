import { OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { MessagesWsService } from './messages-ws.service';
import { Server, Socket } from 'socket.io';
import { NewMessageDto } from './dto/new-message.dto';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from 'src/auth/interfaces';

@WebSocketGateway({ cors: true, namespace: '/' })
export class MessagesWsGateway implements OnGatewayConnection, OnGatewayDisconnect {

  @WebSocketServer() ws: Server;

  constructor(
    private readonly messagesWsService: MessagesWsService,
    private readonly jwtService: JwtService
  ) { }
  async handleConnection(client: Socket) {
    const token = client.handshake.headers.autentication as string;
    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify(token);
      await this.messagesWsService.registerClient(client, payload.id);

    } catch (error) {
      client.disconnect();
      return;
    }
    // console.log(payload)
    this.ws.emit("clients-updated", this.messagesWsService.getConnectedClients());
  }
  handleDisconnect(client: Socket) {
    this.messagesWsService.removeClient(client.id);
    this.ws.emit("clients-updated", this.messagesWsService.getConnectedClients());

  }

  @SubscribeMessage('message-from-client')
  onMessageFromClient(client: Socket, payload: NewMessageDto) {
    //! emite unicamente al cliente.
    // client.emit("message-from-server", {
    //   fulllName: "luisda",
    //   message: payload.message  || "no-message"
    // })
    //! emite a todos MENOS, al cliente inicial
    // client.broadcast.emit("message-from-server", {
    //   fullName: "luisda",
    //   message: payload.message  || "no-message"
    // })
    this.ws.emit('message-from-server', {
      fullName: this.messagesWsService.getUserFullName(client.id),
      message: payload.message || "no-message"
    })
  }

}
